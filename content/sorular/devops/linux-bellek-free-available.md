---
id: linux-bellek-free-available
baslik: free 180 MB gösteriyor: sunucunun belleği bitti mi?
soru_en: The free column shows only 180 MB. Is the server out of memory? Explain free vs available, and RSS vs VSZ.
konu: devops
zorluk: kolay
onem: iyi
tur: cikti
dakika: 5
etiketler: ["linux","memory","page-cache","oom","node"]
kaynaklar: ["repo:software-engineering-roadmap/gates/03-linux.md"]
ilgili: ["container-oom-cpu-throttling","linux-load-average-okuma","os-virtual-memory-paging","arch-ram-vs-storage-page-cache"]
sahip: w6
---
## Soru

Ekip arkadaşın “bellek bitmiş, sunucuyu büyütelim” diyor. Haklı mı? `ps` çıktısındaki Node süreci gerçekten 11 GB mı kullanıyor?

```text
$ free -m
               total        used        free      shared  buff/cache   available
Mem:            7940        2310         180         120        5450        5300
Swap:              0           0           0

$ ps -o pid,vsz,rss,comm -p 2114
    PID      VSZ    RSS COMMAND
   2114 11534336 412000 node
```

## İpuçları

1. Linux boş duran belleği neden boş bırakmak istemez?
2. `buff/cache` içindeki bellek bir uygulama isterse geri verilebilir mi?
3. VSZ adres alanıdır, RSS fiziksel bellektir. Hangisi faturaya yansır?

## Kısa cevap

Bellek bitmemiş: 5,3 GB `available`. Linux boş belleği dosya cache’i için kullanır ve uygulama isteyince geri verir. ==`free` değil `available` sütununa bak.== Node süreci de 11 GB değil, yaklaşık 400 MB fiziksel bellek kullanıyor.

## Cevap

### Sütunlar

| Sütun | Anlamı |
|---|---|
| `free` | Hiç kullanılmayan |
| `buff/cache` | Dosya içerikleri (page cache) ve çekirdek tamponları |
| `available` | Swap’e düşmeden yeni uygulamaya verilebilecek tahmin |
| `shared` | Çoğunlukla tmpfs |

Page cache, diskten okunan dosyanın bellekte kalan kopyasıdır. PostgreSQL gibi uygulamalar bundan doğrudan yararlanır. Cache’i elle boşaltmak (`drop_caches`) sayıyı güzelleştirir, sistemi yavaşlatır.

### VSZ ve RSS

- **VSZ**: sürecin ayırdığı sanal adres alanı. Çoğuna hiç dokunulmamıştır. V8 büyük bir alanı baştan ayırdığı için GB’lar görünmesi normaldir.
- **RSS**: şu an RAM’de duran sayfalar. 412.000 KB ≈ 400 MB.
- **PSS**: paylaşılan sayfaları, paylaşan süreçlere bölerek sayar. RSS’leri toplarsan ortak kütüphaneleri birkaç kez saymış olursun.

```bash
grep -E 'VmRSS|RssAnon|RssFile' /proc/2114/status
sudo grep -E '^(Rss|Pss)' /proc/2114/smaps_rollup
```

### Bellek gerçekten ne zaman bitiyor?

- `available` toplamın yüzde 5-10’una iniyor ve düşmeye devam ediyor.
- `vmstat` içinde `si` ve `so` sürekli sıfırdan büyük.
- `dmesg -T | grep -i 'killed process'` sonuç veriyor.
- `/proc/pressure/memory` içinde `some` değeri yükseliyor.

### OOM killer kimi seçer?

Bellek bulunamazsa çekirdek bir süreci öldürür. Puan (`/proc/<pid>/oom_score`) ağırlıkla bellek kullanımına bakar. ==Bu yüzden ölen süreç, suçlu olan değil en büyük olan olabilir.== Sızıntı küçük bir yardımcıda olsa bile PostgreSQL ölebilir. Kritik süreci korumak için systemd’de `OOMScoreAdjust=-500` verilebilir.

### Sızıntı mı, normal büyüme mi?

Tek ölçüm yetmez, eğilime bak. Node’da RSS trafikle artar ve GC sonrasında tam inmeyebilir. Saatler boyunca, trafik sabitken düzenli yükseliyorsa sızıntı ara:

```js
const mb = (n) => Math.round(n / 1024 / 1024)
setInterval(() => {
  const m = process.memoryUsage()
  console.log({ rss: mb(m.rss), heapUsed: mb(m.heapUsed), external: mb(m.external) })
}, 60_000)
```

`heapUsed` artıyorsa JavaScript nesneleri, yalnız `rss` ya da `external` artıyorsa buffer ve native bellek şüphelidir.

## Aklında kalsın

- `available` gerçek cevap.
- Cache boşa harcanan bellek değildir.
- RSS fiziksel, VSZ adres alanı.
- OOM en büyüğü seçebilir, suçluyu değil.

## Tuzaklar

- `free` düşük diye alarm kurmak. Alarm sürekli çalar.
- Çok süreçte RSS toplayıp toplam bellek sanmak.

## Devamı sorulabilir

- Swap açmak neyi çözer, neyi gizler?
- Container içinde `free -m` neden host’un değerini gösterir?
