---
id: siparis-stok-odeme-tasarimi
baslik: E-ticaret siparişi tasarla: son ürünü iki kişi aynı anda alırsa?
soru_en: Design checkout for an online shop: stock must never go negative, customers must never be charged twice. Two people buy the last item at the same time. What happens?
konu: sistem-tasarimi
zorluk: zor
onem: iyi
tur: tasarim
dakika: 40
etiketler: ["e-commerce","postgresql","payment","saga","idempotency","transaction"]
kaynaklar: ["repo:software-engineering-roadmap/gates/09-system-design.md"]
ilgili: ["be-arch-saga","sd-retries-idempotency","be-arch-outbox","be-data-locking"]
sahip: w6
---
## Soru

Bir mağazanın sipariş akışını tasarla. İki kural var: stok eksiye düşmesin, müşteriden iki kez para çekilmesin. Ödeme dış bir sağlayıcıda. Son ürünü iki kişi aynı anda almak isterse ne olur? Kampanyada tek üründe saniyede 5.000 deneme olursa ne değişir?

## İpuçları

1. “Stoğu oku, yeterliyse azalt” iki adımdır. Arada kim girebilir?
2. Ödeme sayfasında beş dakika geçiren kullanıcının ürünü kimin?
3. Ödeme sağlayıcısı cevap vermedi. Siparişi iptal mi edersin?
4. Webhook iki kez ya da siparişten önce gelirse?

## Kısa cevap

Stok tek koşullu `UPDATE` ile ayrılır, sipariş `PENDING` açılır, ödeme siparişe bağlı idempotency key ile istenir, sonuç webhook ve kontrol job’ıyla kesinleşir. ==Ödeme çağrısı veritabanı transaction’ının dışında yapılır.== Süresi dolan rezervasyon stoğa döner.

## Cevap

### Gereksinim

Katalog hızlı ve biraz eski olabilir. Stok, sipariş ve ödeme doğru olmalı. Kapsam dışı: kargo, iade süreci.

```text
günde 100.000 sipariş ≈ 1,2/sn, tepe ~50/sn      sıradan gün: tek PostgreSQL yeter
kampanya: tek satıra 5.000 deneme/sn             sorun toplam yük değil, tek satırdaki kilit
```

### Veri modeli

```sql
CREATE TABLE stock (
  sku       text PRIMARY KEY,
  available int NOT NULL CHECK (available >= 0),
  reserved  int NOT NULL DEFAULT 0 CHECK (reserved >= 0)
);
CREATE TABLE orders (
  id          uuid PRIMARY KEY,
  customer_id bigint NOT NULL,
  status      text NOT NULL,         -- PENDING, PAID, CANCELLED
  total       numeric(12,2) NOT NULL,
  reserved_until timestamptz NOT NULL
);
CREATE TABLE payments (
  order_id    uuid PRIMARY KEY REFERENCES orders(id),
  provider_id text UNIQUE,
  status      text NOT NULL          -- REQUESTED, SUCCEEDED, FAILED, UNKNOWN
);
```

`order_items` ürünün **o anki adını ve fiyatını** kopyalar. Fiyat yarın değişse de eski sipariş değişmez.

### Son ürün yarışı

```sql
UPDATE stock
SET available = available - $2, reserved = reserved + $2
WHERE sku = $1 AND available >= $2;
-- 1 satır: ayrıldı     0 satır: tükendi
```

İki istek aynı satırı güncellerse ikincisi kilidi bekler, sonra koşulu **güncel değerle** yeniden değerlendirir ve 0 satır günceller. ==Kontrol ile azaltma tek komutta olduğu için yarış kalmaz.== Birden çok ürün varsa satırları `sku` sırasıyla güncelle, deadlock olmaz.

### Akış

```text
1. TX: stok ayır + orders PENDING + payments REQUESTED + outbox     commit
2. sağlayıcı: ödeme oluştur (Idempotency-Key = order id)            transaction DIŞINDA
3. webhook: ödeme tamam
4. TX: orders PAID + reserved azalt + outbox (mail, depo)           commit
```

Ödeme çağrısını transaction içinde yaparsan stok satırı dış API cevap verene kadar kilitli kalır, herkes bekler.

Webhook’u güvenli işle: imzayı doğrula, durum geçişini koşula bağla.

```sql
UPDATE orders SET status = 'PAID' WHERE id = $1 AND status = 'PENDING';  -- ikinci webhook 0 satır
```

Kullanıcının tarayıcısının “ödeme başarılı” sayfasına dönmesine güvenme, doğruluk webhook ya da sunucudan sorgudadır.

### Hata senaryoları

| Durum | Davranış |
|---|---|
| Ödeme reddedildi | Rezervasyonu bırak, `CANCELLED` |
| Sağlayıcı timeout | `UNKNOWN`. Aynı key ile dene ya da durumu sor, iptal etme |
| Webhook hiç gelmedi | Kontrol job’ı birkaç dakikada bir `PENDING` ödemeleri sorar |
| Rezervasyon süresi doldu | Sağlayıcıda ödemeyi iptal et, sonra stoğu bırak |
| Süre doldu, para yine de geldi | Stok varsa onayla, yoksa otomatik iade ve bildirim |
| Mail servisi kapalı | Outbox bekletir, sipariş etkilenmez |

Günün sonunda sağlayıcının raporu ile `payments` tablosunu karşılaştır (reconciliation). Para işinde son emniyet budur.

### Kampanya: tek satırda 5.000 deneme/sn

Aynı satırı güncelleyen işlemler sıraya girer. Seçenekler:

- **Önde eleme**: Redis’te atomik sayaç ile stok kadar isteği geçir, kalanına hemen “tükendi” de. Kesin kayıt yine PostgreSQL’de. Redis sayacı kaybolursa stoktan yeniden kurulur.
- **Bekleme odası**: kullanıcıları kuyruğa al, kontrollü içeri bırak.
- **Stoğu parçala**: 1.000 adedi 10 satıra böl, kilit 10’a dağılır. “Son ürün” birkaç parçada aranır.

### Ödünleşimler

- Stoğu sepete eklerken ayırmak kullanıcıyı rahatlatır ama terk edilmiş sepetler stoğu kilitler. Ödemeye geçerken ayırmak dengelidir.
- Fazla satışa bilerek izin verip özür dilemek bazı işlerde kabul edilir. Karar iş birimine aittir, sor.

## Aklında kalsın

- Koşullu `UPDATE` ile ayır.
- Dış çağrı transaction dışında.
- Timeout belirsizdir, `UNKNOWN` tut.
- Webhook idempotent, kontrol job’ı yedek.
- Gün sonu mutabakatı.

## Tuzaklar

- Stoğu kodda okuyup sonra yazmak.
- Parayı `float` ile tutmak.
- Rezervasyona süre koymamak.

## Devamı sorulabilir

- Sipariş, stok ve ödeme ayrı servislere bölünürse bu akışta ne değişir?
- Kupon kodu “ilk 100 kişi” kuralını nasıl uygularsın?
