---
id: be-data-acid
baslik: Transaction nedir? ACID’in her harfini para transferiyle açıkla
soru_en: What is a transaction? Explain each letter of ACID with a money transfer example.
konu: veritabani
zorluk: kolay
onem: sart
tur: kavram
dakika: 5
etiketler: ["transaction","acid","sql","wal"]
kaynaklar: ["sbe:be-data-acid"]
ilgili: ["db-isolation-levels","be-data-transactional","be-data-locking"]
sahip: w5
---
## Soru

Transaction nedir? Bir hesaptan diğerine para aktarırken ACID’in dört harfi neyi garanti eder?

## İpuçları

1. Para ilk hesaptan düştü, ikinciye eklenmeden sunucu çöktü. Ne olmalı?
2. Dört harfi dört ayrı kaza gibi düşün: yarıda kalma, kural ihlali, eşzamanlılık, elektrik kesintisi.
3. Isolation tam ya da hiç değildir, seviyeleri vardır.
4. Commit edilen verinin çökmeden sağ çıkmasını değişiklik günlüğü (WAL) sağlar.

## Kısa cevap

Transaction, birden çok işlemi tek bütün yapar: ya hepsi uygulanır ya hiçbiri. ==Atomicity yarım kalmayı, Consistency kural ihlalini, Isolation eşzamanlı karışmayı, Durability commit sonrası kaybı önler.==

## Cevap

### Transfer

```sql
BEGIN;

UPDATE accounts SET balance = balance - 100
WHERE id = 1 AND balance >= 100;
-- etkilenen satır 0 ise bakiye yetersiz: ROLLBACK

UPDATE accounts SET balance = balance + 100 WHERE id = 2;

COMMIT;
```

![SQL transaction bloğu](img/29-be-sql-transaction.gif)

Birinci `UPDATE` 0 satır etkilerse veritabanı hata vermez. Satır sayısını **uygulama** kontrol edip geri almalı. Yoksa para yoktan var olur.

### Dört harf

| Harf | Garanti | Transferde |
|---|---|---|
| Atomicity | Ya hep ya hiç | Para düştüyse eklenmiştir |
| Consistency | Commit sonunda kısıtlar geçerli | `CHECK (balance >= 0)` bozulmaz |
| Isolation | Eşzamanlı işlemler seviyenin izin verdiği kadar ayrıdır | Başkası yarım transferi görmez |
| Durability | Commit edilen veri çökmeden sonra da vardır | Onaylanan transfer kaybolmaz |

**Consistency** yalnızca veritabanına tanımladığın kuralları kapsar. “Toplam para sabit kalmalı” kuralını bir kısıtla anlatmadıysan doğru kod yazmak sana düşer.

**Durability** için PostgreSQL değişikliği önce WAL adlı günlüğe yazar ve diske indirir, sonra commit’i onaylar. Çökme sonrası günlükten tamamlar. `synchronous_commit = off` bu beklemeyi kaldırır, son birkaç commit kaybolabilir.

### CAP’teki C aynı şey değil

==ACID’deki Consistency kuralların bozulmamasıdır, CAP’teki Consistency bütün kopyaların en güncel veriyi göstermesidir.== İkisi farklı sorulara cevap verir.

### Günlük işte

- Transaction’ı kısa tut. İçinde HTTP çağrısı yapma; kilit ve bağlantı boşa tutulur.
- Açık `BEGIN` yoksa her komut kendi transaction’ıdır (autocommit).
- Transaction yalnızca veritabanını geri alır. Gönderilen e-posta ya da bellekteki liste geri gelmez.

## Aklında kalsın

- Atomicity: yarım iş yok.
- Consistency: tanımlı kurallar korunur.
- Isolation: seviyesi seçilir.
- Durability: WAL ile commit kalıcıdır.

## Tuzaklar

- Etkilenen satır sayısını kontrol etmemek.
- Transaction kullanınca yarış koşullarının bittiğini sanmak.

## Devamı sorulabilir

- İki farklı veritabanına yazan bir işlemi nasıl güvenli yaparsın?
- PostgreSQL’in varsayılan isolation seviyesi neye izin verir?
