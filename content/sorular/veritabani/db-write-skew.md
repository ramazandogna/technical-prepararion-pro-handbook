---
id: db-write-skew
baslik: İki doktor aynı anda nöbetten çıktı, nöbetçi kalmadı. Write skew nedir?
soru_en: Two doctors go off call at the same time and nobody is left. Explain write skew and how to prevent it in PostgreSQL.
konu: veritabani
zorluk: zor
onem: iyi
tur: hata-bul
dakika: 8
etiketler: ["postgresql","write-skew","serializable","isolation"]
kaynaklar: ["repo:software-engineering-roadmap/gates/06-postgresql.md"]
ilgili: ["db-isolation-levels","be-data-locking","db-locks-deadlocks"]
sahip: w5
---
## Soru

Kural: her an **en az bir doktor** nöbetçi olmalı. Ayşe ve Can nöbetçi. İkisi de aynı anda “nöbetten çık” diyor. Kod şöyle, izolasyon `REPEATABLE READ`:

```sql
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT count(*) FROM doctors WHERE on_call = true;   -- 2 döner, devam et
UPDATE doctors SET on_call = false WHERE name = 'Ayşe';
COMMIT;
```

Sonuçta nöbetçi kalmıyor. Neden, nasıl önlersin?

## İpuçları

1. İkisi de sayımı yaparken ne görüyor?
2. Aynı satırı mı, farklı satırları mı güncelliyorlar? Veritabanı neyi çakışma sayar?
3. Çakışmayı görünür kılmak için ortak bir şeyi kilitleyebilir misin?

## Kısa cevap

İki transaction da 2 nöbetçi görür ve **farklı** satırları günceller, bu yüzden Repeatable Read çakışma bulmaz. Buna write skew denir: ==okuduğun şeye göre karar verip başka bir satırı yazarsın ve karar artık geçersizdir.== `SERIALIZABLE` ve yeniden deneme ya da okunan satırları `FOR UPDATE` ile kilitlemek çözer.

## Cevap

### Zaman çizgisi

```text
T1 (Ayşe)                     T2 (Can)
count -> 2
                              count -> 2
Ayşe = false
                              Can = false
COMMIT                        COMMIT          nöbetçi: 0
```

Aynı satırı güncelleselerdi Repeatable Read ikincisini `40001` ile durdururdu. Burada yazmalar ayrı.

### Lost update ile farkı

| | Lost update | Write skew |
|---|---|---|
| Yazılan satır | Aynı | Farklı |
| Bozulan | Bir değer | Birden çok satırı kapsayan kural |
| Repeatable Read yeter mi? | PostgreSQL’de evet | Hayır |

### Çözüm 1: SERIALIZABLE

```sql
BEGIN ISOLATION LEVEL SERIALIZABLE;
-- aynı kod
COMMIT;   -- birinden biri: ERROR 40001 could not serialize access
```

PostgreSQL okuma ve yazma bağımlılıklarını izler, tehlikeli durumda birini iptal eder. Uygulama **transaction’ın tamamını** yeniden dener. İkinci denemede sayım 1 çıkar ve kural uygulanır.

Koruma yalnızca ilgili bütün transaction’lar `SERIALIZABLE` ise geçerlidir. Biri düşük düzeyde çalışırsa kuralı bozabilir.

### Çözüm 2: Okuduğunu kilitle

```sql
BEGIN;
SELECT id FROM doctors WHERE on_call = true ORDER BY id FOR UPDATE;
-- uygulama: dönen satır sayısı 2'den azsa vazgeç
UPDATE doctors SET on_call = false WHERE name = 'Ayşe';
COMMIT;
```

İkinci transaction bekler. Read Committed’da kilit açılınca koşulu yeniden kontrol eder ve Ayşe’yi artık görmez.

`count(*)` ile `FOR UPDATE` birlikte kullanılamaz, satırları seçip uygulamada say.

### Kilitlenecek satır yoksa

“Bu oda o saatte boş mu?” sorusunda sonuç boştur, kilitlenecek satır yoktur. Seçenekler:

- Ortak bir satırı kilitle: `SELECT 1 FROM rooms WHERE id = 7 FOR UPDATE`.
- ==Kuralı veritabanı kısıtına çevir, en sağlamı budur:==

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE bookings ADD CONSTRAINT no_overlap
  EXCLUDE USING gist (room_id WITH =, during WITH &&);
```

Çakışan ikinci rezervasyon, izolasyon ne olursa olsun reddedilir.

### Nerede çıkar?

Toplantı odası, “en az bir yönetici kalsın”, iki hesabın toplam limiti, kullanıcı başına en çok 5 kayıt. Ortak desen: birden çok satırı oku, kurala bak, birini yaz.

## Aklında kalsın

- Farklı satırlar, ortak kural: write skew.
- Repeatable Read yakalamaz.
- `SERIALIZABLE` ve `40001` için yeniden deneme.
- Mümkünse kısıt kullan.

## Tuzaklar

- “Transaction kullandım, güvendeyim” demek.
- `SERIALIZABLE` açıp yeniden denemeyi yazmamak.

## Devamı sorulabilir

- “Kullanıcı başına en çok 5 kayıt” kuralını nasıl korursun?
- `SERIALIZABLE` yoğun sistemde neden pahalı olabilir?
