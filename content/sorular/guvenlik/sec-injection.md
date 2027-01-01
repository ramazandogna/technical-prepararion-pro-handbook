---
id: sec-injection
baslik: Bu iki endpoint’te SQL ve NoSQL injection nerede?
soru_en: Both handlers are exploitable. Explain the attack on each and fix them.
konu: guvenlik
zorluk: orta
onem: sart
tur: hata-bul
dakika: 7
etiketler: ["sql-injection","nosql-injection","postgresql","mongodb","zod"]
kaynaklar: ["ios:sec-injection"]
ilgili: ["sec-owasp-top10","sec-broken-access-control","sec-password-hashing"]
sahip: w3
---
## Soru

İki handler da injection’a açık. Her birinde saldırının nasıl çalıştığını açıkla ve kodu düzelt.

```ts
// 1) PostgreSQL: arama ve sıralama
app.get('/products', async (req, res) => {
  const { q, sort = 'name' } = req.query
  const rows = await db.query(
    `SELECT id, name, price FROM products WHERE name ILIKE '%${q}%' ORDER BY ${sort}`,
  )
  res.json(rows)
})

// 2) MongoDB: giriş
app.post('/login', async (req, res) => {
  const user = await users.findOne({ email: req.body.email, password: req.body.password })
  if (!user) return res.status(401).end()
  res.json(issueSession(user))
})
```

## İpuçları

1. `q` içinde tek tırnak varsa SQL metni nerede kapanır?
2. Parametre (`$1`) değerler için çalışır. `ORDER BY` sütun adı için de çalışır mı?
3. JSON gövdesindeki `password` string olmak zorunda mı? Nesne gelirse MongoDB onu nasıl yorumlar?
4. Değere parametre, sütun adına izin listesi, gövdeye şema, parolaya hash doğrulaması.

## Kısa cevap

İkisi de kullanıcı girdisini sorgunun **yapısına** karıştırıyor. ==Değerleri parametreyle gönderir, sütun adlarını izin listesinden seçerim.== MongoDB tarafında gövdenin tipini şemayla doğrular, parolayı sorguda değil hash ile denetlerim.

## Cevap

### 1. SQL injection

`q` tırnağı kapatıp kendi SQL’ini ekleyebilir. Örneğin `' UNION SELECT id, email, password_hash FROM users --` sütun sayısı ve tipleri tutarsa kullanıcı tablosunu cevaba taşır. Sonuç ekrana yansımasa bile saldırgan cevap süresine ya da hataya bakarak veri çıkarabilir.

`sort` da açıktır ve parametreyle **düzelmez**: parametre değer taşır, sütun adı değer değildir.

```ts
const SORTS = {
  name: 'name ASC',
  price: 'price ASC',
  newest: 'created_at DESC',
} as const

app.get('/products', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : ''
  const key = String(req.query.sort ?? 'name')
  const order = Object.hasOwn(SORTS, key) ? SORTS[key as keyof typeof SORTS] : SORTS.name

  const { rows } = await db.query(
    `SELECT id, name, price FROM products
     WHERE name ILIKE '%' || $1 || '%' ORDER BY ${order} LIMIT 50`,
    [q],
  )
  res.json(rows)
})
```

==Parametreli sorguda metin ve değer ayrı gider, veritabanı değeri hiçbir zaman SQL olarak yorumlamaz.== `${order}` burada güvenli, çünkü kullanıcıdan değil senin sabitlerinden geliyor.

ORM’ler de varsayılan olarak parametre kullanır. Kaçış kapıları açığı geri getirir: Prisma’da `$queryRawUnsafe`, Knex’te string birleştirilmiş `raw`.

### 2. NoSQL (operatör) injection

JSON gövdesi nesne taşıyabilir:

```json
{ "email": "admin@example.com", "password": { "$ne": null } }
```

Sorgu “parolası null olmayan admin” anlamına gelir ve parola bilinmeden giriş yapılır.

```ts
const LoginSchema = z.object({ email: z.email(), password: z.string().min(1).max(200) })

app.post('/login', async (req, res) => {
  const body = LoginSchema.safeParse(req.body)
  if (!body.success) return res.status(400).end()

  const user = await users.findOne({ email: body.data.email })
  const ok = await argon2.verify(user?.passwordHash ?? DUMMY_HASH, body.data.password)
  if (!user || !ok) return res.status(401).end()

  res.json(await issueSession(user))
})
```

Burada daha büyük bir hata da vardı: parola düz metin saklanıp sorguda karşılaştırılıyordu.

### Zararı azaltan katman

Uygulamanın veritabanı kullanıcısına yalnızca gereken tablolar için gereken yetkiyi ver. Injection olsa bile erişebileceği alan daralır.

## Aklında kalsın

- Değer = parametre, kimlik (sütun, tablo) = izin listesi.
- JSON gövdesi string vaat etmez, şemayla doğrula.
- ORM’in “raw” ve “unsafe” kapılarına dikkat.
- Parola sorguda değil `verify` ile denetlenir.

## Tuzaklar

- Tırnakları elle kaçırmak.
- “MongoDB’de injection olmaz” demek.
- `SORTS[req.query.sort]` yazıp `constructor` gibi miras gelen anahtarları unutmak.

## Devamı sorulabilir

- Second-order SQL injection nedir?
- Kullanıcı `%` yazarsa `ILIKE` araması nasıl davranır?
