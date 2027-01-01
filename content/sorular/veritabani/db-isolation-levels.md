---
id: db-isolation-levels
baslik: Isolation seviyeleri hangi anomalileri önler? PostgreSQL varsayılanı neye izin verir?
soru_en: Explain the SQL isolation levels and the anomalies each permits. What is PostgreSQL's default, and how does MVCC implement it?
konu: veritabani
zorluk: zor
onem: sart
tur: kavram
dakika: 8
etiketler: ["isolation","transaction","mvcc","postgresql","mysql"]
kaynaklar: ["ios:db-isolation-levels","sbe:be-data-isolation"]
ilgili: ["be-data-locking","db-mvcc-vacuum","db-write-skew","be-data-acid"]
sahip: w5
---
## Soru

Isolation seviyelerini ve izin verdikleri anomalileri açıkla: dirty read, non-repeatable read, phantom read, lost update, write skew.

PostgreSQL varsayılan olarak hangisini kullanır? MVCC (satırların birden çok sürümünü tutma) bunu nasıl sağlar?

## İpuçları

1. Önce anomalileri birer örnekle yaz. Seviyeler onlara göre anlaşılır.
2. PostgreSQL commit edilmemiş veriyi hiçbir seviyede göstermez.
3. Anahtar soru: veri fotoğrafı her komutta mı yenilenir, yoksa transaction boyunca sabit mi kalır?
4. `SERIALIZABLE` çakışan transaction’ı iptal eder. Uygulaman `40001` hatasında ne yapmalı?

## Kısa cevap

PostgreSQL’in varsayılanı Read Committed’dır: her komut o ana kadar commit edilmiş veriyi görür, bu yüzden lost update olabilir. Repeatable Read bütün transaction’a tek fotoğraf verir, Serializable ise sıralı çalışmış gibi bir sonuç garanti eder ve gerekirse transaction’ı iptal eder. ==Pratikte Read Committed’da kalır, kritik güncellemeyi atomik SQL ya da kilitle korurum.==

## Cevap

### Anomaliler

| Anomali | Ne olur |
|---|---|
| Dirty read | T2, T1’in commit etmediği değeri okur, T1 geri alınır |
| Non-repeatable read | T1 aynı satırı iki kez okur, arada T2 değiştirir |
| Phantom read | T1 aynı aralığı iki kez sorgular, arada yeni satır gelir |
| Lost update | İkisi de 10 okur, ikisi de 9 yazar. Bir satış kaybolur |
| Write skew | İkisi aynı veriyi okur, farklı satırlara yazar, ortak kural bozulur |

### Seviyeler, PostgreSQL’de

| Seviye | Fotoğraf | Kalan risk |
|---|---|---|
| Read Uncommitted | Read Committed gibi davranır | Aynı |
| **Read Committed** (varsayılan) | Her komutta yeni | Non-repeatable, phantom, lost update |
| Repeatable Read | Transaction’ın ilk sorgusunda bir kez | Write skew |
| Serializable | Bir kez, ayrıca bağımlılık takibi | Yok, ama iptal olabilir |

SQL standardı Repeatable Read’de phantom’a izin verir. ==PostgreSQL’in Repeatable Read’i phantom’u da engeller.==

Repeatable Read’de başka bir transaction’ın değiştirdiği satırı güncellemeye çalışırsan `could not serialize access due to concurrent update` hatası alırsın. Lost update sessizce olmaz.

### Diğer veritabanları

- Oracle ve SQL Server’ın varsayılanı da Read Committed’dır.
- MySQL InnoDB’nin varsayılanı Repeatable Read’dir. Kilitli okumalarda next-key lock phantom’ların çoğunu engeller. Ama düz `SELECT` ile okuyup sonra yazarsan lost update yine mümkündür.

Seviye adı aynı olsa da davranış veritabanına göre değişir.

### MVCC kısaca

Güncelleme satırın üstüne yazmaz, **yeni bir sürüm** ekler. Her sürüm kendisini oluşturan ve silen transaction numarasını taşır (`xmin`, `xmax`). Fotoğraf hangi sürümün görüneceğini belirler.

Sonuç: okuyan yazanı, yazan okuyanı bekletmez. Yalnızca aynı satırı yazanlar birbirini bekler. Eski sürümleri `VACUUM` temizler.

### Lost update’i düzeltmek

```sql
-- 1. Atomik güncelleme: çoğu zaman yeter
UPDATE products SET stock = stock - 1 WHERE id = $1 AND stock > 0;

-- 2. Hesap uygulamada yapılacaksa önce kilitle
SELECT stock FROM products WHERE id = $1 FOR UPDATE;
```

Üçüncü yol sürüm kolonuyla optimistic locking’dir.

### Serializable ve tekrar deneme

```ts
async function serializable<T>(work: (c: PoolClient) => Promise<T>, tries = 3): Promise<T> {
  for (let i = 1; ; i++) {
    const c = await pool.connect()
    try {
      await c.query('BEGIN ISOLATION LEVEL SERIALIZABLE')
      const result = await work(c)
      await c.query('COMMIT')
      return result
    } catch (e: any) {
      await c.query('ROLLBACK').catch(() => {})
      if (e.code !== '40001' || i >= tries) throw e
    } finally {
      c.release()
    }
  }
}
```

Transaction’ın **tamamı** yeniden çalışmalı, yalnızca son komut değil. İçinde e-posta göndermek gibi yan etki olmamalı.

Spring’de seviye `@Transactional(isolation = Isolation.REPEATABLE_READ)` ile seçilir.

## Aklında kalsın

- PostgreSQL varsayılanı Read Committed, fotoğraf komut başına.
- Repeatable Read’de fotoğraf transaction başına, phantom yok.
- Serializable kullanıyorsan `40001`’de tekrar dene.
- Lost update için önce atomik `UPDATE` düşün.

## Tuzaklar

- PostgreSQL’de Repeatable Read’in phantom’a izin verdiğini söylemek.
- Her yerde Serializable önerip tekrar denemeyi anmamak.

## Devamı sorulabilir

- Koltuk rezervasyonunda aynı koltuğun iki kez satılmasını nasıl önlersin?
- Write skew’e bir örnek ver. Repeatable Read neden yetmez?
