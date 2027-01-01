---
id: sd-api-data-modelling
baslik: Makale yorumları için API, tablo, index ve sayfalama tasarla
soru_en: Design the API and data model for comments on articles: create, list newest first with pagination, edit, delete.
konu: sistem-tasarimi
zorluk: kolay
onem: iyi
tur: tasarim
dakika: 12
etiketler: ["api-design","rest","pagination","postgresql","data-modelling"]
kaynaklar: ["ios:sd-api-data-modelling"]
ilgili: ["be-int-cursor-pagination","be-api-pagination","db-btree-composite-index","sec-broken-access-control"]
sahip: w6
---
## Soru

Makale yorumları için API ve veri modeli tasarla: ekle, en yeniden eskiye sayfalı listele, düzenle, sil. Uç noktalar, tablo ve index nasıl görünür, sayfalamayı nasıl yaparsın?

## İpuçları

1. En sık çalışacak sorgu hangisi? Tasarıma oradan başla.
2. “X makalesinin yorumları, en yeni önce” sorgusunu hangi index birebir karşılar?
3. `OFFSET 10000` neden yavaşlar, araya yeni yorum girince ne olur?
4. Giriş yapmış olmak, başkasının yorumunu silebilmek için yeterli mi?

## Kısa cevap

Erişim deseninden başlar, `(article_id, created_at, id)` index’i ve keyset (cursor) sayfalama kullanırım. Yazma uçlarında sahiplik kontrolü ve tekrar denemeye karşı `Idempotency-Key` vardır. ==Index, sorgunun filtresi ve sırasıyla birebir aynı olmalıdır.==

## Cevap

### Uç noktalar

```text
GET    /articles/:articleId/comments?limit=20&cursor=...   200 { items, nextCursor }
POST   /articles/:articleId/comments   { body }            201 yorum
PATCH  /comments/:id                   { body }            200  yalnız yazar
DELETE /comments/:id                                       204  yazar ya da moderatör
```

- Adres isim, eylem HTTP fiilidir.
- Durum kodları: `400` biçim hatası, `401` giriş yok, `403` yetki yok, `404` yok, `409` çakışma, `429` sınır aşıldı.
- Tek hata biçimi: `{ "error": { "code", "message", "details" } }`.
- Sürümleme: alan eklemek geriye uyumludur, var olan alanın anlamını değiştirme.

### Tablo

```sql
CREATE TABLE comments (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  article_id bigint NOT NULL REFERENCES articles(id),
  author_id  bigint NOT NULL REFERENCES users(id),
  body       text   NOT NULL CHECK (length(body) BETWEEN 1 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz,
  deleted_at timestamptz
);
CREATE INDEX comments_article_newest
  ON comments (article_id, created_at DESC, id DESC);
```

### Cursor sayfalama

```sql
SELECT id, author_id, body, created_at, deleted_at
FROM comments
WHERE article_id = $1
  AND (created_at, id) < ($2, $3)     -- ilk sayfada bu satır yok
ORDER BY created_at DESC, id DESC
LIMIT 21;                             -- 20 göster, 21. varsa devamı var
```

| | Offset | Cursor |
|---|---|---|
| 500. sayfa | 10.000 satırı okuyup atar | Index’te doğrudan o noktaya iner |
| Araya kayıt girerse | Tekrar ya da atlama | Etkilenmez |
| “37. sayfaya git” | Var | Yok |

`id` neden sırada? İki yorum aynı anda yazılmış olabilir. ==Yalnız `created_at` ile sıralarsan eşit zamanlı satırlar sayfa sınırında kaybolur.== Cursor’ı `(created_at, id)` değerinin base64 hali olarak ver, client içeriğine güvenmesin.

JavaScript `Date` milisaniye, PostgreSQL mikrosaniye tutar. Cursor’a zamanı `Date` üzerinden koyarsan hassasiyet kaybolur ve satır atlanabilir, metin olarak taşı.

### Yazma güvenliği

```sql
UPDATE comments SET body = $1, updated_at = now()
WHERE id = $2 AND author_id = $3 AND deleted_at IS NULL;
```

0 satır güncellendiyse `404` ya da `403` dön. Kontrol sorgunun içinde olduğu için unutulmaz ve IDOR (başkasının kaydına id ile erişme) kapanır.

POST’a `Idempotency-Key` kabul et: bağlantı koptu diye yeniden gönderilen istek ikinci yorum üretmez.

### Diğer kararlar

- **Yumuşak silme**: `deleted_at` dolar, listede “[silindi]” görünür, yanıtların yeri bozulmaz. Kişisel veri silme talebinde `body` gerçekten temizlenmeli.
- **Yorum sayısı** her yerde gösteriliyorsa `articles.comment_count` alanını aynı transaction’da güncelle. Çok yoğun makalede bu satır kilit noktası olur.
- **Hız sınırı**: kullanıcı başına dakikada birkaç yorum.

## Aklında kalsın

- Önce erişim deseni, sonra tablo.
- Index = filtre + sıra + benzersiz alan.
- Değişen listede cursor.
- Kimlik doğrulama yetmez, sahiplik de sorulur.

## Tuzaklar

- Büyük listede offset.
- Yetkiyi yalnız arayüzde düğmeyi gizleyerek sağlamak.

## Devamı sorulabilir

- İç içe yanıtları nasıl modellersin ve sayfalarsın?
- GraphQL bu ekran için ne zaman daha uygun olur?
