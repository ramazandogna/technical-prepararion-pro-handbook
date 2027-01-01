---
id: db-upsert-race-condition
baslik: “Varsa güncelle, yoksa ekle” kodu neden çift kayıt üretir, nasıl düzeltirsin?
soru_en: Some tenants end up with two Slack connections. Why does this check-then-insert code create duplicates, and how do you make it correct under concurrency?
konu: veritabani
zorluk: orta
onem: sart
tur: hata-bul
dakika: 8
etiketler: ["race-condition","upsert","unique-constraint","prisma","postgresql"]
kaynaklar: ["ios:db-upsert-race-condition"]
ilgili: ["be-api-idempotency","db-isolation-levels","be-data-locking"]
sahip: w5
---
## Soru

Bazı tenant’larda (müşteri hesabı) **iki “Slack” bağlantısı** oluşuyor ve panel eski token’ı gösteriyor. Endpoint kullanıcı “Bağlan”a basınca çağrılıyor, istemci zaman aşımında tekrar deniyor. Neden oluyor, nasıl düzeltirsin?

```ts
// POST /integrations/:provider/connect
async function connectAccount(tenantId: string, provider: string, token: string) {
  const existing = await prisma.connection.findFirst({ where: { tenantId, provider } })
  if (existing) {
    return prisma.connection.update({ where: { id: existing.id }, data: { token } })
  }
  return prisma.connection.create({ data: { tenantId, provider, token } })
}
```

## İpuçları

1. Aynı tenant için 5 ms arayla iki istek gelsin. İkisini satır satır yan yana yürüt.
2. İkisi de ekleme yapmadan önce “yok” görebilir. İki eklemeyi de gören tek katman hangisi?
3. `(tenantId, provider)` üzerinde unique constraint, sessiz çifti görünür bir hataya çevirir.
4. Sonra okuma ve yazmayı tek komuta indir: `upsert` ya da `INSERT ... ON CONFLICT DO UPDATE`.

## Kısa cevap

İki istek de kaydı “yok” görüp ayrı ayrı ekliyor. ==Benzersizlik bir `if` ile değil, veritabanı kısıtıyla sağlanır.== Var olan çiftleri temizler, `(tenantId, provider)` için unique constraint ekler ve yazmayı tek komutluk upsert’e çeviririm.

## Cevap

### Yarış

| A isteği | B isteği |
|---|---|
| `findFirst`: yok | |
| | `findFirst`: yok |
| `create` | |
| | `create`: ikinci satır |

Sonraki `findFirst` iki satırdan birini döner. Güncelleme diğerine giderse panel eski token’ı gösterir.

Kodu bir transaction’a almak **yetmez**. Read Committed’da A, B’nin commit etmediği satırı göremez, ikisi de ekler.

### 1. Çiftleri temizle

```sql
DELETE FROM "Connection" a
USING "Connection" b
WHERE a."tenantId" = b."tenantId"
  AND a.provider = b.provider
  AND (a."updatedAt", a.id) < (b."updatedAt", b.id);   -- en yenisi kalır
```

Bunu yapmazsan constraint ekleyen migration hata verir. Canlı sistemde önce kodu düzelt ya da temizlik ve kısıtı arka arkaya çalıştır, yoksa arada yeni çift oluşur.

### 2. Kısıtı ekle

```text
model Connection {
  id        String   @id @default(cuid())
  tenantId  String
  provider  String
  token     String
  updatedAt DateTime @updatedAt

  @@unique([tenantId, provider])
}
```

### 3. Tek komutta yaz

```ts
return prisma.connection.upsert({
  where: { tenantId_provider: { tenantId, provider } },
  create: { tenantId, provider, token },
  update: { token },
})
```

SQL karşılığı:

```sql
INSERT INTO "Connection" (id, "tenantId", provider, token, "updatedAt")
VALUES ($1, $2, $3, $4, now())
ON CONFLICT ("tenantId", provider)
DO UPDATE SET token = EXCLUDED.token, "updatedAt" = now();
```

`EXCLUDED`, eklenmek istenen satırdır. Prisma 7’ye kadarki istemci, koşullar uygunsa (tek unique anahtar, iç içe yazma yok) bu komutu kullanır. Değilse önce okur sonra yazar ve çakışmada `P2002` verir. Yakalayıp bir kez yeniden dene, ikinci deneme güncelleme yoluna girer.

Prisma 8’in `upsert` yazımı farklıdır, orada ürettiği SQL’i logdan kontrol et.

### Doğal anahtar yoksa

- Transaction süresince `pg_advisory_xact_lock(hashtext($1))` ile aynı işin ikincisini beklet.
- Ya da Serializable kullan ve `40001`’de tekrar dene.

Aynı kalıp her yerde var: “e-posta alınmamışsa kullanıcı oluştur”, “hesap başına bir aktif abonelik”. Sonuncusu için koşullu kısıt yazılır:

```sql
CREATE UNIQUE INDEX one_active_subscription
  ON subscriptions (account_id) WHERE status = 'active';
```

## Aklında kalsın

- Önce bak sonra ekle, eşzamanlı istekte bozulur.
- Transaction bu yarışı çözmez, unique constraint çözer.
- Upsert tek komuttur.
- Kısıttan önce eski çiftleri temizle.

## Tuzaklar

- Node belleğinde mutex kullanmak. İkinci sunucu onu görmez.
- Butonu devre dışı bırakınca sorunun bittiğini sanmak.

## Devamı sorulabilir

- `ON CONFLICT DO NOTHING` mevcut satırı döner mi? Onu nasıl alırsın?
- Aynı kalıpla ödeme için idempotency anahtarını nasıl saklarsın?
