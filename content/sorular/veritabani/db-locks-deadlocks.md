---
id: db-locks-deadlocks
baslik: İki transfer işi “deadlock detected” hatası veriyor. Hangi çözümler doğru?
soru_en: Two transfer jobs occasionally fail with "deadlock detected". Which fixes are correct?
konu: veritabani
zorluk: orta
onem: iyi
tur: kavram
dakika: 5
etiketler: ["kilit","deadlock","transaction","postgresql"]
kaynaklar: ["ios:db-locks-deadlocks"]
ilgili: ["db-isolation-levels","be-data-locking","db-upsert-race-condition"]
sahip: w5
---
## Soru

İki transfer işi aynı anda çalışıyor. Birincisi önce 1, sonra 2 numaralı hesabı güncelliyor. İkincisi önce 2, sonra 1. Arada bir biri **“deadlock detected”** ile düşüyor.

Hangileri doğru çözüm?

- **a)** Satırları hep aynı sırayla kilitle, örneğin artan id.
- **b)** İzolasyonu `SERIALIZABLE` yap.
- **c)** İptal edilen transaction’ı yeniden dene.
- **d)** Transaction’ları kısa tut, kilit varken ağ çağrısı bekleme.
- **e)** Transaction’ı kaldır, her `UPDATE` kendi başına commit olsun.

## İpuçları

1. Kim hangi satırı tutuyor, kim hangisini bekliyor? Çiz.
2. İki iş de önce 1’i kilitleseydi döngü oluşur muydu?
3. PostgreSQL döngüyü kendisi çözer ve birini iptal eder. Uygulama bu hatayla ne yapmalı?

## Kısa cevap

Doğru olanlar **a, c ve d**. Deadlock, iki transaction’ın birbirinin kilidini beklemesidir; PostgreSQL birini iptal eder. ==Hep aynı sırada kilitlemek döngüyü önler, yeniden deneme de kalan durumları çözer.==

## Cevap

### Ne oluyor?

```text
İş 1: satır 1'i kilitledi ----- satır 2'yi bekliyor
İş 2: satır 2'yi kilitledi ---- satır 1'i bekliyor      döngü
```

PostgreSQL bir kilidi `deadlock_timeout` (varsayılan 1 saniye) kadar bekleyince döngü arar. Bulursa bir tarafı `40P01` koduyla iptal eder, diğeri devam eder.

### Aynı sırayla kilitle

```sql
BEGIN;
SELECT id FROM accounts WHERE id IN (1, 2) ORDER BY id FOR UPDATE;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;
```

İkinci iş de önce 1’i ister, bekler ve sırası gelince devam eder. Döngü kurulamaz.

### Yeniden dene

```ts
async function withRetry<T>(run: () => Promise<T>, tries = 3): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await run()                                   // transaction'ın TAMAMI
    } catch (e: any) {
      if (i >= tries || !['40P01', '40001'].includes(e.code)) throw e
      await new Promise((r) => setTimeout(r, 2 ** i * 20 + Math.random() * 50))
    }
  }
}
```

Transaction baştan çalışmalı. Okuduğun değerler artık eski olabilir.

### Neden b ve e yanlış?

- **b:** `SERIALIZABLE` de satır kilidi alır, deadlock yine olur. Üstüne `40001` hataları gelir.
- **e:** Deadlock kalkar ama iki güncelleme arasında çökersen para kaybolur.

### Kilit bilgisi

| İşlem | Kilit |
|---|---|
| Düz `SELECT` | Satır kilidi yok, MVCC sayesinde |
| `UPDATE`, `DELETE`, `FOR UPDATE` | Satır kilidi |
| Çoğu `ALTER TABLE` | Bütün tablo, okumalar dahil |

==`ALTER TABLE` uzun bir sorgunun arkasında beklerken, ondan sonra gelen herkes de onu bekler.== Migration’da `SET lock_timeout = '3s'` kullan ve yeniden dene.

Kim kimi bekliyor, üretimde şöyle görünür:

```sql
SELECT pid, pg_blocking_pids(pid) AS bekledigi, state, query
FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0;
```

Foreign key de gizli kilit alır: alt tabloya ekleme, üst satırda hafif bir kilit tutar. “Yalnızca insert yapıyorum” derken deadlock görmenin nedeni bu olabilir.

## Aklında kalsın

- Deadlock bir bekleme döngüsüdür.
- Aynı sırayla kilitle.
- `40P01` gelince transaction’ı baştan dene.
- Kilit tutarken dış servis çağırma.

## Tuzaklar

- Daha yüksek izolasyonun deadlock’u önlediğini sanmak.
- Yalnızca hata veren `UPDATE`’i yeniden denemek.

## Devamı sorulabilir

- Tek bir `UPDATE ... WHERE id IN (...)` iki işte de deadlock yaratabilir mi?
- `FOR UPDATE SKIP LOCKED` nerede işe yarar?
