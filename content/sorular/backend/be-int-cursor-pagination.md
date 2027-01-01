---
id: be-int-cursor-pagination
baslik: OFFSET neden yavaşlar? Cursor pagination’ı nasıl yazarsın?
soru_en: GET /projects?page=500 is slow and users see the same item twice while scrolling. Explain why, then implement cursor pagination.
konu: backend
zorluk: orta
onem: sart
tur: kod
dakika: 20
etiketler: ["pagination","postgresql","sql","performans","nestjs"]
kaynaklar: ["ios:be-int-cursor-pagination","sbe:be-api-pagination"]
ilgili: ["be-pagination-versioning","db-btree-composite-index","be-data-spring-data"]
sahip: w5
---
## Soru

`GET /projects?page=500&limit=20` yavaş. Ayrıca kullanıcı listeyi kaydırırken yeni kayıt eklenince aynı öğeyi iki kez görüyor.

Nedenini açıkla. Sonra tek bir tenant (müşteri hesabı) için en yeniden eskiye `GET /projects?limit=20&cursor=...` endpoint’ini yaz.

## İpuçları

1. PostgreSQL `OFFSET 10000` için atladığı satırları okumak zorunda mı?
2. Kullanıcı ikinci sayfadayken listenin başına bir kayıt eklenirse üçüncü sayfa ne gösterir?
3. “N satır atla” yerine “son gördüğümden sonrakileri ver” de. `created_at` tek başına yeter mi?
4. Koşul: `(created_at, id) < ($2, $3)`. Index: `(tenant_id, created_at DESC, id DESC)`. Bir fazla satır çekersen sonraki sayfanın olup olmadığını anlarsın.

## Kısa cevap

`OFFSET` atlanan bütün satırları yine okur, bu yüzden derin sayfa yavaştır ve araya kayıt girince satırlar kayar. Cursor yöntemi son görülen sıralama anahtarını saklar ve ondan sonrasını ister. ==Uygun index ile 500. sayfa, ilk sayfa kadar hızlıdır.==

## Cevap

### OFFSET’in iki sorunu

- **Maliyet:** `OFFSET 10000 LIMIT 20` 10.020 satır okur, 10.000’ini atar.
- **Kayma:** Başa bir satır eklenince her şey bir sıra iner, sonraki sayfa bir öğeyi tekrarlar. Silme olursa bir öğe atlanır.

### Sorgu ve index

Sıralama anahtarı benzersiz olmalı. Birçok satır aynı `created_at` değerini taşıyabilir, bu yüzden `id` eklenir.

```sql
CREATE INDEX projects_tenant_feed
  ON projects (tenant_id, created_at DESC, id DESC);

SELECT id, name, created_at
FROM projects
WHERE tenant_id = $1
  AND (created_at, id) < ($2, $3)
ORDER BY created_at DESC, id DESC
LIMIT 21;
```

`(a, b) < (x, y)` satır karşılaştırmasıdır: önce `a`, eşitse `b` karşılaştırılır. Index de aynı sırada dizildiği için veritabanı doğrudan doğru noktaya gider.

### Endpoint

```ts
type Cursor = { createdAt: string; id: string }

const encode = (c: Cursor) => Buffer.from(JSON.stringify(c)).toString('base64url')

function decode(raw: string): Cursor {
  try {
    const c = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'))
    if (typeof c?.createdAt === 'string' && typeof c?.id === 'string') return c
  } catch {}
  throw new BadRequestException('invalid cursor')
}

export async function listProjects(pool: Pool, tenantId: string, q: { limit?: string; cursor?: string }) {
  const limit = Math.min(Math.max(Math.trunc(Number(q.limit)) || 20, 1), 100)
  const after = q.cursor ? decode(q.cursor) : null

  const params: unknown[] = [tenantId, limit + 1]
  let where = 'tenant_id = $1'
  if (after) {
    params.push(after.createdAt, after.id)
    where += ' AND (created_at, id) < ($3::timestamptz, $4::uuid)'
  }

  const { rows } = await pool.query(
    `SELECT id, name, created_at, created_at::text AS cursor_ts
       FROM projects WHERE ${where}
      ORDER BY created_at DESC, id DESC LIMIT $2`,
    params,
  )

  const hasMore = rows.length > limit
  const page = rows.slice(0, limit)
  const last = page.at(-1)
  return {
    items: page.map(({ cursor_ts, ...p }) => p),
    nextCursor: hasMore && last ? encode({ createdAt: last.cursor_ts, id: last.id }) : null,
  }
}
```

`WHERE` metnine kullanıcı verisi eklenmiyor, yalnızca sabit koşul ekleniyor. Değerler parametre olarak gidiyor.

### Gözden kaçan ayrıntılar

- **Hassasiyet:** PostgreSQL mikrosaniye, JS `Date` milisaniye tutar. ==Cursor’ı `Date` nesnesinden üretirsen satır atlayabilirsin.== Bu yüzden metin değeri SQL’den alınır.
- **Opak cursor:** İstemci içeriğini yorumlamamalı. Biçimi sonra değiştirebilirsin.
- **Sınır:** `limit` değerini kes, yoksa biri milyon satır ister.
- **Yetki:** `tenant_id` cursor’dan değil, doğrulanmış oturumdan gelir.

### Hangisini seçersin?

| Cursor | Offset |
|---|---|
| Feed, sonsuz kaydırma, dışa aktarma, açık API | Küçük admin tablosu |
| Sabit maliyet, kayma yok | Sayfa numarasına atlanabilir |
| “37. sayfaya git” yok | Derin sayfa pahalı |

Toplam sayı gerekiyorsa `COUNT(*)` ayrıca pahalıdır. Yaklaşık sayı göstermek ya da “1000+” demek çoğu ekranda yeter.

## Aklında kalsın

- `OFFSET` atladığını da okur.
- Cursor son satırın sıralama anahtarıdır.
- Benzersiz bir `id` ekle, index sırası sorguyla aynı olsun.
- `limit + 1` çek, sonraki sayfayı öyle anla.

## Tuzaklar

- Yalnız `created_at` ile cursor yapmak.
- `ORDER BY` ile uyuşmayan index kullanmak.
- Sınırsız `limit` kabul etmek.

## Devamı sorulabilir

- “Önceki sayfa” bağlantısını nasıl desteklersin?
- Kullanıcı istediği kolona göre sıralayabiliyorsa cursor ne içermeli?
- `COUNT(*)` çalıştırmadan toplam sayıyı nasıl gösterirsin?
