---
id: arch-cpu-vs-io-bound
baslik: Gece işi 20 dakikadan 3 saate çıktı, CPU %12. Sorun nerede?
soru_en: A nightly job went from 20 minutes to 3 hours while CPU sits at 12% and iowait is near zero. Is it CPU-bound or I/O-bound, and what do you measure next?
konu: bilgisayar-mimarisi
zorluk: zor
onem: sart
tur: hata-bul
dakika: 8
etiketler: ["performans","cpu-bound","io-bound","postgresql","node"]
kaynaklar: ["ios:arch-cpu-vs-io-bound"]
ilgili: ["be-conc-concurrency-parallelism","os-load-average","db-explain-analyze"]
sahip: w4
---
## Soru

200.000 kaydı işleyen gece işi 20 dakikadan 3 saate çıktı. 8 çekirdekli sunucuda `top` toplam CPU’yu %12, `%wa` değerini sıfıra yakın gösteriyor.

Bu iş CPU-bound mu, I/O-bound mu? Sırada neyi ölçersin? Cevap çözümü nasıl değiştirir?

## İpuçları

1. CPU boş, disk beklemesi de yok. Process ne yapıyor olabilir?
2. Veritabanına ya da API’ye giden ağ turu da I/O’dur, ama `%wa` içinde görünmez.
3. 200.000’i kayıt başına süreyle çarp. 3 saat için kayıt başına kaç ms gerekir?
4. Dikkat: 8 çekirdekte tek thread’i dolduran iş toplamda %12,5 görünür. Bunu nasıl elersin?

## Kısa cevap

Büyük olasılıkla I/O-bound: iş ağda, yani veritabanı ya da API cevabında bekliyor. 3 saat / 200.000 kayıt, kayıt başına yaklaşık 54 ms eder ve bu sıralı ağ turuna uyar. ==Ama önce tek çekirdeğin dolu olup olmadığına bakarım, çünkü 8 çekirdekte %12, tam dolu bir çekirdek de olabilir.==

## Cevap

### Önce şüpheyi ele

```bash
top -H -p <pid>     # thread başına CPU
pidstat -t -p <pid> 1
```

- Bir thread %100’de ise iş **CPU-bound** ve tek thread’e sıkışmış.
- Tüm thread’ler düşükse iş **bekliyor**.

Toplam yüzdeye bakıp karar vermek bu soruda en sık yapılan hatadır.

### Bekliyorsa: nerede?

| Ölç | Ne arıyorsun |
|---|---|
| Kayıt başına süre (log ya da trace) | Çok sayıda hızlı çağrı mı, birkaç yavaş çağrı mı |
| `pg_stat_statements` | Hangi sorgu, kaç çağrı, ortalama süre |
| `EXPLAIN (ANALYZE, BUFFERS)` | Tablo büyüyünce index’siz kalan sorgu |
| `ping`, `mtr` | Veritabanı başka bölgeye mi taşındı |
| Pool bekleme süresi, HTTP 429 | Bağlantı yetmiyor ya da rate limit var |

Kod değişmeden yavaşladıysa soru “ne değişti?” olmalı: veri miktarı, sorgu planı, ağ gecikmesi ya da karşı servisin limiti.

### I/O-bound çözümü

Önce tur sayısını azalt, sonra turları üst üste bindir:

```ts
// Önce: 200.000 ayrı sorgu
for (const id of ids) {
  const row = await db.query('SELECT * FROM items WHERE id = $1', [id])
  await handle(row)
}

// Sonra: 1000’lik gruplar, 200 sorgu
for (let i = 0; i < ids.length; i += 1000) {
  const batch = ids.slice(i, i + 1000)
  const { rows } = await db.query('SELECT * FROM items WHERE id = ANY($1)', [batch])
  await handleMany(rows)
}
```

Gruplanamayan dış API çağrılarında **sınırlı** concurrency kullan, örneğin aynı anda 20 istek. 200.000 isteği tek `Promise.all` ile başlatmak belleği ve karşı servisi zorlar. Burada CPU eklemek işe yaramaz.

### CPU-bound çözümü

- Algoritmayı düzelt: iç içe iki döngüyle eşleştirme O(n²)’dir, `Map` ile O(n) olur.
- Worker thread ya da birden çok process’e böl.
- Nerede vakit geçtiğini gör: `node --cpu-prof job.js`.

Burada tek thread üzerinde concurrency artırmak işe yaramaz.

### Hesap modeli

Little yasası: ==throughput = eşzamanlı iş sayısı / iş başına gecikme.== 50 ms’lik çağrıda tek sıra saniyede 20 kayıt yapar, 20 eşzamanlı çağrı 400 kayıt. 200.000 kayıt 8 ile 9 dakikaya iner.

## Aklında kalsın

- Düşük CPU ve düşük `%wa` ağ beklemesini düşündürür.
- Toplam CPU yüzdesini çekirdek sayısıyla oku.
- I/O işi concurrency ve batch ile, CPU işi algoritma ve çekirdekle hızlanır.

## Tuzaklar

- I/O-bound işe daha büyük makine almak.
- Sınırsız `Promise.all`.

## Devamı sorulabilir

- Concurrency sınırını nasıl seçersin?
- İş yarıda kalırsa kaldığı yerden nasıl devam eder?
