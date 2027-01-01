---
id: be-data-locking
baslik: Optimistic ve pessimistic locking farkı ne? Son ürün iki kez satılmasın
soru_en: What is the difference between optimistic and pessimistic locking, how do you apply them in JPA, and when do you choose each?
konu: veritabani
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 7
etiketler: ["jpa","locking","optimistic","pessimistic","spring","postgresql"]
kaynaklar: ["sbe:be-data-locking"]
ilgili: ["db-isolation-levels","db-locks-deadlocks","be-redis-distributed-lock"]
sahip: w5
---
## Soru

Bir kampanyada aynı ürünü 100 kişi aynı anda alıyor. Kod stoku okuyor, kontrol ediyor ve yazıyor; sonuçta olmayan ürün satılıyor.

Optimistic ve pessimistic locking bu sorunu nasıl çözer? JPA’da nasıl yazılır, hangisini ne zaman seçersin?

## İpuçları

1. İki istek aynı anda “stok 1” okuyabilir mi?
2. Biri önce kilitler, sonra okur. Diğeri kilitlemez, yazarken “arada değişmiş mi” diye bakar.
3. Çakışma nadirse beklemek boşuna, sıksa sürekli tekrar denemek pahalı.
4. Kontrol ve düşme tek bir `UPDATE ... WHERE stock >= :qty` içinde yapılabilir mi?

## Kısa cevap

Optimistic locking kilit almaz, yazarken sürüm kolonunu kontrol eder; pessimistic locking satırı okurken kilitler ve diğerlerini bekletir. Çakışma nadirse optimistic, sık ve işlem kısaysa pessimistic seçerim. ==Stok düşürmek gibi işlerde ikisinden önce tek bir koşullu `UPDATE` düşünürüm.==

## Cevap

### Sorun

```text
A: stok oku -> 1          B: stok oku -> 1
A: 1 >= 1, yaz 0          B: 1 >= 1, yaz 0     iki satış, bir ürün
```

### Çoğu zaman en iyisi: atomik UPDATE

```java
@Modifying
@Query("update Product p set p.stock = p.stock - :qty where p.id = :id and p.stock >= :qty")
int decreaseStock(Long id, int qty);

if (repo.decreaseStock(id, qty) == 0) throw new OutOfStockException(id);
```

Kontrol ve yazma tek komutta olur. Veritabanı satırı kısa süre kilitler, ikinci istek güncel stoku görür.

### Optimistic locking

```java
@Entity
class Product {
  @Id Long id;
  int stock;
  @Version Long version;
}
```

Hibernate güncellemeyi şöyle yazar:

```sql
UPDATE product SET stock = ?, version = 8 WHERE id = ? AND version = 7;
```

0 satır etkilenirse başka biri değiştirmiştir. `OptimisticLockException` fırlar, Spring bunu `ObjectOptimisticLockingFailureException` olarak verir. İşlemi baştan dene ya da kullanıcıya “kayıt değişti” de.

İki kişinin aynı formu düzenlemesi için idealdir. Kullanıcı formu 10 dakika açık tutarken veritabanında kilit tutulmaz. Sürüm numarasını forma koy ve geri gelen değerle karşılaştır.

### Pessimistic locking

```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
@Query("select p from Product p where p.id = :id")
Optional<Product> findForUpdate(Long id);
```

Bu `SELECT ... FOR UPDATE` üretir ve transaction bitene kadar kilidi tutar. Bekleme süresine sınır koy.

PostgreSQL’de satır başına süre verilemez, yalnızca `NOWAIT` ve `SKIP LOCKED` vardır. Süre için `SET LOCAL lock_timeout = '3s'` kullan ve hint’in sende ne ürettiğini SQL logunda kontrol et.

### Seçim

| Durum | Seçim |
|---|---|
| Sayaç, stok, bakiye | Atomik koşullu `UPDATE` |
| Form düzenleme, nadir çakışma | Optimistic |
| Sık çakışma, kısa işlem, hesap uygulamada | Pessimistic |
| Tablodan iş dağıtan worker’lar | `FOR UPDATE SKIP LOCKED` |

```sql
SELECT id FROM jobs
WHERE status = 'pending'
ORDER BY id
LIMIT 10
FOR UPDATE SKIP LOCKED;   -- başkasının aldığı satırları atlar
```

==Çok çakışan satırda optimistic locking, sürekli başarısız olan denemelere dönüşür.==

İş birden çok veritabanına yayılıyorsa satır kilidi yetmez. Redis ile dağıtık kilit düşünülür, ama kilidin süresi iş bitmeden dolabilir. Doğruluk için yine veritabanı kısıtına güven.

## Aklında kalsın

- Oku, kontrol et, yaz kalıbı yarışa açıktır.
- Önce atomik `UPDATE`, sonra kilit.
- Optimistic: sürüm kontrolü ve tekrar deneme.
- Pessimistic: kısa transaction ve bekleme sınırı.

## Tuzaklar

- `@Version` ekleyip çakışma hatasını ele almamak.
- Satır kilitliyken dış servis çağırmak.

## Devamı sorulabilir

- `@Modifying` ile yapılan toplu güncelleme `@Version` değerini artırır mı?
- 100 bin kişi aynı anda tek ürünü almaya çalışırsa satır kilidi yeter mi?
