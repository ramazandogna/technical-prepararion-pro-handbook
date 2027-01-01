---
id: sec-broken-access-control
baslik: Giriş yapan herkes başka müşterinin raporunu neden görebilir?
soru_en: Users are authenticated and the UI only shows their own reports. Why is this endpoint still vulnerable, and how do you stop the mistake from happening again?
konu: guvenlik
zorluk: kolay
onem: sart
tur: hata-bul
dakika: 6
etiketler: ["idor","multi-tenant","authorization","prisma","postgresql"]
kaynaklar: ["ios:sec-broken-access-control"]
ilgili: ["be-sec-authn-authz","sec-owasp-top10","be-int-multi-tenant-rls"]
sahip: w3
---
## Soru

Kullanıcılar giriş yapmış, arayüz de yalnızca kendi raporlarını gösteriyor. Bu iki endpoint neden hâlâ açık? Düzelt ve aynı hatanın tekrarını zorlaştıracak bir yapı öner.

```ts
router.get('/reports/:id', requireAuth, async (req, res) => {
  const report = await prisma.report.findUnique({ where: { id: req.params.id } })
  if (!report) return res.status(404).end()
  res.json(report)
})

router.patch('/reports/:id', requireAuth, async (req, res) => {
  const report = await prisma.report.update({ where: { id: req.params.id }, data: req.body })
  res.json(report)
})
```

## İpuçları

1. `requireAuth` kim olduğunu söyler. Bu rapora bakabileceğini hangi satır denetliyor?
2. URL’deki id’yi başka bir müşterinin raporuyla değiştir. İki handler ne yapar?
3. `data: req.body` ile istemci hangi sütunları yazabilir?
4. Sorguya `tenantId` ekle, yazılabilir alanları şemayla sınırla, kuralı veri katmanına taşı.

## Kısa cevap

Endpoint kimliği doğruluyor, yetkiyi denetlemiyor; id’yi değiştiren herkes başka müşterinin raporuna ulaşır (IDOR). `data: req.body` de istemciye `tenantId` dahil her sütunu yazdırır. ==Her sorguyu çağıranın tenant’ıyla sınırlar, yazılabilir alanları izin listesine alırım.==

## Cevap

### İki açık

1. **IDOR:** Sorguda rapor ile kullanıcı arasında bağ yok. Arayüzün gizlemesi bir şey değiştirmez, istek elle de atılır. UUID kullanmak da çözüm değildir, id’ler link, log ve ekran görüntüsüyle yayılır.
2. **Mass assignment:** İstemci `{"tenantId": "baska"}` gönderip raporu başka müşteriye taşıyabilir.

### Düzeltme

```ts
const UpdateReport = z.strictObject({
  title: z.string().max(200).optional(),
  notes: z.string().optional(),
})

router.get('/reports/:id', requireAuth, async (req, res) => {
  const report = await prisma.report.findFirst({
    where: { id: req.params.id, tenantId: req.user.tenantId },
  })
  if (!report) return res.status(404).end()
  res.json(toReportDto(report)) // iç alanları dışarı verme
})

router.patch('/reports/:id', requireAuth, requirePermission('report:update'), async (req, res) => {
  const body = UpdateReport.safeParse(req.body)
  if (!body.success) return res.status(400).end()
  const { count } = await prisma.report.updateMany({
    where: { id: req.params.id, tenantId: req.user.tenantId },
    data: body.data,
  })
  if (count === 0) return res.status(404).end()
  res.status(204).end()
})
```

Yabancı kayıtta 403 yerine 404 dönmek kaydın varlığını da gizler. `tenantId` istekten değil, doğrulanmış oturumdan gelir.

### Tekrarını zorlaştır

==Kuralı geliştiricinin hafızasına değil yapıya bırak.==

- **Tenant bağlamlı veri katmanı:** `reportsFor(tenantId).find(id)`. Tenant vermeden sorgu yazılamaz.
- **PostgreSQL Row-Level Security:** Uygulama unutsa da veritabanı satırı vermez.

```sql
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports FORCE ROW LEVEL SECURITY; -- tablo sahibine de uygula
CREATE POLICY tenant_isolation ON reports
  USING (tenant_id = current_setting('app.tenant_id')::uuid);
```

- **Çapraz tenant testi:** A olarak giriş yap, B’nin her kaynağında 404 bekle. Her endpoint için çalıştır.
- **Merkezi politika:** Dağınık `if` yerine `can(user, 'update', report)`.

## Aklında kalsın

- Kimlik doğrulama yetki değildir.
- Tenant koşulu `WHERE` içinde olsun, okumada da yazmada da.
- Girdi ve çıktı için ayrı şema kullan.
- RLS ve çapraz tenant testi unutmayı yakalar.

## Tuzaklar

- Tahmin edilemez id’ye güvenmek.
- GET’i düzeltip PATCH ve DELETE’i unutmak.
- Pool kullanırken `app.tenant_id`’yi transaction dışında ayarlamak. Değer sonraki isteğe sızabilir, `SET LOCAL` kullan.

## Devamı sorulabilir

- Mevcut bir kod tabanında IDOR’ları nasıl ararsın?
- Connection pool ile RLS’i nasıl birlikte kullanırsın?
