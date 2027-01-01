---
id: os-cgroup-cpu-throttling
baslik: Ortalama CPU düşükken p99 neden sıçrıyor? CPU throttling nedir?
soru_en: Your container averages 30% of its CPU limit, yet p99 latency spikes to 100 ms and more. How can CPU throttling explain this?
konu: isletim-sistemi
zorluk: zor
onem: iyi
tur: hata-bul
dakika: 6
etiketler: ["linux","cgroup","docker","kubernetes","latency"]
kaynaklar: ["repo:software-engineering-roadmap/gates/03-linux.md"]
ilgili: ["os-virtual-memory-paging","os-load-average","be-ops-k8s"]
sahip: w4
---
## Soru

Container’ın CPU limiti 500m. Grafikte ortalama kullanım limitin %30’u. Yine de bazı istekler 20 ms yerine 120 ms sürüyor. CPU limiti nasıl uygulanır ve bunu nasıl kanıtlarsın?

## İpuçları

1. Limit saniyede bir değil, çok daha kısa aralıklarla uygulanır.
2. 500m, her 100 ms’de kaç ms CPU demek?
3. Dört thread aynı anda çalışırsa bu pay ne kadar sürede biter?

## Kısa cevap

CPU limiti 100 ms’lik dönemler halinde uygulanır, pay erken biterse container dönem sonuna kadar durdurulur (throttling). ==Ortalama düşük olsa bile kısa patlamalar payı bitirir ve p99’u yükseltir.== Kanıtı `cpu.stat` içindeki `throttled_usec` değeridir.

## Cevap

### Mekanizma

Container bir cgroup içinde çalışır. cgroup, process grubunun kaynağını sınırlayan kernel özelliğidir. 500m limit şöyle yazılır:

```bash
cat /sys/fs/cgroup/cpu.max
# 50000 100000     → her 100.000 µs’de en fazla 50.000 µs
```

```text
0 ms          12,5 ms                           100 ms
|── 4 thread ──|────────── durdurulmuş ──────────|── devam
 4 × 12,5 = 50 ms
```

GC ya da JSON işleyen dört thread, 50 ms’lik payı 12,5 ms’de bitirir. Kalan 87,5 ms boyunca hiçbir thread çalışmaz. O anda gelen istek bekler. Bir dakikalık ortalamada bu görünmez.

### Kanıt

```bash
cat /sys/fs/cgroup/cpu.stat
# nr_periods 12000
# nr_throttled 1800        → dönemlerin %15’inde durdurulmuş
# throttled_usec 96000000
```

İki ölçüm arasındaki artışa bak. Prometheus’ta karşılığı `container_cpu_cfs_throttled_periods_total` / `container_cpu_cfs_periods_total` oranıdır.

Yerelde dene:

```bash
docker run --rm -d --name t --cpus=0.5 node:24 node -e "while(true){}"
docker exec t cat /sys/fs/cgroup/cpu.stat
docker rm -f t
```

### Ne yaparsın?

- **Limiti yükselt ya da kaldır, request’i doğru ver.** Kubernetes’te CPU request paylaşım ağırlığıdır, boş CPU varken fazlasını kullanmana izin verir. Ekibin politikası limit istiyorsa p99’a göre seç.
- **Thread sayısını pay ile uyumlu tut.** Pod 1 CPU almışsa 32 thread’lik havuz payı daha hızlı bitirir. JVM container limitini okur, başka kütüphaneler host’un çekirdek sayısını görebilir.
- **Patlamayı azalt:** büyük JSON’u parçala, ağır işi ayrı worker’a taşı.

### CPU ve bellek limiti farkı

==CPU limiti aşılınca yavaşlarsın, bellek limiti aşılınca öldürülürsün.== Biri `throttled_usec`, diğeri exit code 137 bırakır.

## Aklında kalsın

- Pay 100 ms’lik dönemlerle verilir.
- Çok thread payı hızlı bitirir.
- Ortalamaya değil `nr_throttled` artışına bak.

## Tuzaklar

- p99 sıçramasını hemen veritabanına yormak.
- “%30 kullanıyoruz, CPU sorunu yok” demek.

## Devamı sorulabilir

- Limit olmadan bir pod komşularını nasıl etkiler?
- JVM açılışı düşük CPU limitinde neden çok uzar?
