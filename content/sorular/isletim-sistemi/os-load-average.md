---
id: os-load-average
baslik: Load average 12 ama CPU %15. Bu nasıl mümkün?
soru_en: Load average is 12 on a 4-core server but CPU usage is only 15%. What does load average count, and where do you look next?
konu: isletim-sistemi
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 5
etiketler: ["linux","load-average","cpu","iowait","performans"]
kaynaklar: ["repo:software-engineering-roadmap/gates/03-linux.md"]
ilgili: ["arch-cpu-vs-io-bound","os-linux-signals-permissions","os-cgroup-cpu-throttling"]
sahip: w4
---
## Soru

4 çekirdekli sunucuda `uptime` çıktısı `load average: 12.10, 11.80, 6.30`. CPU kullanımı ise %15. Load average neyi sayar? Bu tablo ne söylüyor ve sırada neye bakarsın?

## İpuçları

1. Load yüzde değildir, process sayısıdır.
2. Linux yalnız CPU isteyenleri değil, bir grubu daha sayar.
3. Üç sayı 1, 5 ve 15 dakikanın ortalaması. Yük artıyor mu, azalıyor mu?

## Kısa cevap

Linux’ta load average, çalışan ya da CPU bekleyenlerle birlikte disk bekleyen (D durumundaki) görevleri de sayar. ==Yüksek load ve düşük CPU, görevlerin CPU’yu değil depolamayı beklediğini gösterir.== Sırada D durumundaki process’lere ve disk gecikmesine bakarım.

## Cevap

### Sayıyı okuma

- Çekirdek sayısına böl. 4 çekirdekte 4, CPU’nun tam dolduğu ama kimsenin beklemediği sınırdır. 12 ise üç katıdır.
- 1 dakika > 15 dakika: yük yeni artmış. Burada sorun son 10 ile 15 dakikada başlamış.

### CPU satırı

```text
%Cpu(s): 10.0 us,  5.0 sy,  0.0 ni, 25.0 id, 60.0 wa,  0.0 hi,  0.0 si,  0.0 st
```

| Alan | Zaman nerede | Yüksekse |
|---|---|---|
| `us` | Uygulama kodu | Profil al |
| `sy` | Kernel | Çok syscall ya da context switch |
| `wa` | Boşta, disk bekleyen iş var | Disk yavaş ya da doygun |
| `st` | Hypervisor’ın aldığı süre | Komşu VM, makine tipi |
| `id` | Gerçekten boş | |

Ağ cevabı bekleyen process S durumundadır. ==Yavaş bir API ya da uzaktaki veritabanı ne load’u ne de `wa`’yı yükseltir.== Bu iki sayı normalken servis yavaşsa trace’e bak.

### Sıradaki komutlar

```bash
ps -eo state,pid,wchan:20,cmd | awk '$1 == "D"'   # kim bekliyor
iostat -x 1                                        # await, %util
pidstat -d 1                                       # process başına disk
cat /proc/pressure/io                              # işlerin I/O yüzünden durduğu süre oranı
```

Tipik nedenler: disk IOPS sınırına dayanmış bulut volume’u, yedekleme işi, index’siz büyük tablo taraması, cevap vermeyen NFS bağlantısı.

### Tersi: load düşük, istekler yavaş

Container’da CPU limiti varsa makine boş görünürken senin process’in durdurulabilir. O durumda load’a değil `cpu.stat` içindeki throttling sayaçlarına bak.

## Aklında kalsın

- Load = R + D durumundaki görevler.
- Çekirdek sayısına bölmeden yorumlama.
- Yüksek load, düşük CPU: disk.
- Ağ beklemesi load’da görünmez.

## Tuzaklar

- Load’u görüp hemen daha çok çekirdekli makine almak.
- `%wa` düşük diye I/O sorunu yok demek. CPU başka işle doluysa `wa` da düşük görünür.

## Devamı sorulabilir

- `%util` 100 olan NVMe diskte gerçekten sınırda mısın?
- 8 çekirdekte tek thread’lik iş load’u kaç yapar?
