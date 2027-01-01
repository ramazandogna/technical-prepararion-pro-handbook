---
id: linux-load-average-okuma
baslik: Load average 16 ama CPU boş. Sunucu neden yavaş?
soru_en: Load average is 16 on a 4-core machine but the CPU is mostly idle. What is going on, and how do you confirm it?
konu: devops
zorluk: orta
onem: iyi
tur: cikti
dakika: 5
etiketler: ["linux","cpu","load-average","vmstat","performance"]
kaynaklar: ["repo:software-engineering-roadmap/gates/03-linux.md"]
ilgili: ["be-ops-linux","linux-bellek-free-available","os-concurrency-parallelism-scheduling","arch-cpu-vs-io-bound"]
sahip: w6
---
## Soru

Kullanıcılar yavaşlık bildiriyor. 4 çekirdekli sunucuda şunu gördün. CPU neredeyse boşken load neden 16? Sonraki komutun ne?

```text
$ uptime
 14:02:11 up 12 days,  load average: 16.20, 15.80, 9.10

$ vmstat 1 3
procs -----------memory---------- ---swap-- -----io---- -system-- ------cpu-----
 r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st
 1 15      0 412000  90000 5210000   0    0 88000  4100 4200 7900  6  4  8 82  0
 0 16      0 409000  90000 5214000   0    0 91000  3900 4100 7700  5  4  7 84  0
```

## İpuçları

1. Linux’ta load average yalnız CPU bekleyenleri mi sayar?
2. `r` ve `b` sütunları ne demek?
3. `wa` yüzde 82. Bu süre boyunca CPU ne bekliyor?
4. Üç load sayısı 1, 5 ve 15 dakikalık. Sorun ne zaman başlamış?

## Kısa cevap

Linux’ta load, çalışmaya hazır süreçlerle birlikte kesintisiz uykuda, çoğunlukla disk bekleyen (D durumu) süreçleri de sayar. `b = 15` ve `wa = 82` sorunun disk I/O olduğunu gösterir. ==Yüksek load “CPU yetmiyor” demek değildir, “bir şey bekleniyor” demektir.==

## Cevap

### Sayıları oku

- **load 16,2 / 4 çekirdek**: ortalama 16 iş ya çalışıyor ya bekliyor.
- **16 → 15,8 → 9,1** (1, 5, 15 dk): son 15 dakikanın içinde yükselmiş. Sırayı ters okusaydın sorunun geçmekte olduğunu sanırdın.
- **r = 1**: CPU bekleyen yok.
- **b = 15**: 15 süreç kesintisiz uykuda.
- **us 6, sy 4, id 8, wa 82**: CPU’nun yapacak işi yok, çünkü işler diski bekliyor.
- **bi = 88.000**: diskten saniyede yaklaşık 88 MB okunuyor (birim 1 KiB blok).
- **si, so = 0**: swap yok, yani bellek yetersizliği kaynaklı disk trafiği değil.

### CPU sütunları

| Sütun | Anlamı | Yüksekse |
|---|---|---|
| `us` | Uygulama kodu | Sıcak döngü, profiler aç |
| `sy` | Çekirdek | Çok syscall, çok bağlantı, context switch |
| `wa` | Boş ama I/O bekliyor | Disk ya da ağ diski |
| `st` | Hypervisor başkasına verdi | Komşu VM ya da biten CPU kredisi |

`us + sy` yüksek ve `r` çekirdek sayısından büyükse gerçek CPU darboğazıdır. Karar iki sayıyla verilir: `r` mi büyük, `b` mi?

### Kim okuyor?

```bash
iostat -xz 1 3                       # hangi disk, bekleme (r_await), %util
sudo iotop -oPa                      # hangi süreç ne kadar okudu
ps -eo state,pid,comm,wchan | awk '$1=="D"'    # D durumundakiler neyi bekliyor
```

`iostat`, sysstat paketindedir. Her sunucuda olmayabilir.

Sık çıkan nedenler: index’siz bir sorgunun bütün tabloyu diskten okuması, yedekleme işi, bulut diskinin IOPS kotasının dolması, takılan NFS. Süreç `postgres` ise sıradaki adım veritabanı:

```sql
SELECT pid, state, wait_event_type, wait_event, now() - query_start AS sure, left(query, 80)
FROM pg_stat_activity WHERE state <> 'idle' ORDER BY sure DESC;
```

### D durumundaki süreç

Kesintisiz uykudaki süreç, I/O bitene kadar çoğunlukla `SIGKILL`’e bile cevap vermez. ==`kill -9` işe yaramıyorsa süreç değil, beklediği disk ya da ağ dosya sistemi sorunludur.==

### Container’da

`uptime` container içinde çalıştırılsa da host’un load’unu gösterir. Container’ın kendi sıkışmasını `/sys/fs/cgroup/cpu.stat` ve PSI dosyaları (`/sys/fs/cgroup/io.pressure`) gösterir.

## Aklında kalsın

- Load = çalışan + CPU bekleyen + D durumundaki.
- Çekirdek sayısına böl, sonra `r` ve `b`’ye bak.
- `wa` diski, `st` komşuyu işaret eder.
- Üç sayı eğilimi gösterir.

## Tuzaklar

- Load yüksek diye hemen daha çok çekirdek almak.
- `wa` düşük diye disk sorununu elemek. CPU başka işle doluysa bekleme `wa`’da görünmez.

## Devamı sorulabilir

- `us` yüzde 95 olsaydı sıradaki üç adımın ne olurdu?
- Load 4, çekirdek 4. Sistem dolu mu?
