---
id: container-oom-cpu-throttling
baslik: Container 137 ile ölüyor, bazen de CPU boşken yavaşlıyor. Neden?
soru_en: A container keeps exiting with code 137, and at other times it is slow while average CPU looks low. Explain memory and CPU limits and how you confirm each.
konu: devops
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 7
etiketler: ["docker","cgroup","oom","cpu","kubernetes","node","java"]
kaynaklar: ["repo:software-engineering-roadmap/gates/03-linux.md"]
ilgili: ["ops-containers-vs-vms","linux-bellek-free-available","be-ops-k8s","be-jvm-memory"]
sahip: w6
---
## Soru

Aynı serviste iki belirti var:

1. Container arada **137** koduyla kapanıyor, uygulama log’unda hata yok.
2. Ortalama CPU yüzde 40 görünürken p99 gecikme sıçrıyor.

İkisi de sınırlardan (limit) geliyor olabilir. Nasıl doğrular, nasıl düzeltirsin?

## İpuçları

1. 137 = 128 + 9. 9 numaralı sinyal hangisi, uygulama onu yakalayabilir mi?
2. CPU sınırı “yavaş çalış” demek midir, yoksa “payın bitti, bekle” mi?
3. 0,5 CPU, 100 ms’lik her dönemde kaç ms çalışma hakkı verir?
4. Node ya da JVM, container’ın sınırını biliyor mu?

## Kısa cevap

137, sürecin `SIGKILL` ile öldüğünü gösterir, en sık nedeni bellek sınırını aşınca devreye giren OOM killer’dır. CPU sınırı ise süreci öldürmez, dönem payı bitince duraklatır (throttling). ==Bellek sınırı öldürür, CPU sınırı bekletir.==

## Cevap

### Belirti 1: OOM kill

```bash
docker inspect --format '{{.State.OOMKilled}} {{.State.ExitCode}}' api    # true 137
sudo dmesg -T | grep -i 'killed process' | tail -3
kubectl describe pod api-7d9 | grep -A3 'Last State'                      # Reason: OOMKilled
```

`OOMKilled` false ise `SIGKILL` başka yerden gelmiştir: `docker stop` süresi dolmuş olabilir ya da host genelinde bellek bitmiştir.

Uygulama log’u boştur, çünkü `SIGKILL` yakalanamaz. Öncesini görmek için bellek metriğine bak: düz bir çizgi sonra ani ölüm mü, günlerce tırmanış mı?

Çözüm sırası:

1. **Çalışma zamanına sınırı bildir.** Toplam bellek = heap + buffer + thread stack + native. Heap’i sınıra eşitleme, pay bırak.

```bash
docker run -m 512m api node --max-old-space-size=384 dist/main.js
docker run -m 1g   api java -XX:MaxRAMPercentage=75 -jar app.jar
```

Node’da heap sınırı container sınırından küçükse, bellek dolunca `JavaScript heap out of memory` hatası ve stack izi görürsün. Sessiz 137’den çok daha teşhis edilebilirdir.

2. Sızıntı varsa bul, limiti büyütmek geciktirir.
3. Yük gerçekten bu kadar istiyorsa limiti artır.

### Belirti 2: CPU throttling

`--cpus=0.5`, varsayılan 100 ms’lik dönemde 50 ms çalışma hakkıdır. Dört thread aynı anda çalışırsa hak 12,5 ms’de biter:

```text
0 ms        12,5 ms                                      100 ms
| 4 thread  | bütün container bekliyor, 87,5 ms          | yeni hak
```

İstek bu aralığa denk gelirse 10 ms’lik iş 100 ms sürer. Dakikalık ortalama CPU düşük kalır, p99 sıçrar. Doğrula:

```bash
docker exec api cat /sys/fs/cgroup/cpu.stat
# nr_periods 12000
# nr_throttled 3100        dönemlerin %26'sında durduruldu
# throttled_usec 84000000
```

Bunlar cgroup v2 yollarıdır. Değerler artıştır, iki ölçüm arasındaki farka bak. Kubernetes’te karşılığı `container_cpu_cfs_throttled_periods_total` metriğidir.

Çözüm: sınırı artır, thread sayısını çekirdek payına göre ayarla (`UV_THREADPOOL_SIZE`, JVM’de `-XX:ActiveProcessorCount`). ==Kubernetes’te gecikmeye duyarlı servislerde birçok ekip CPU request verip CPU limit koymaz.== Böylece boş CPU kullanılabilir, çekişme anında paylar request oranında dağıtılır. Bellekte ise limit koymak gerekir.

### Kendin üret

```bash
docker run --rm -m 128m node:26-slim \
  node -e "const a=[]; setInterval(() => a.push(Buffer.alloc(10e6, 1)), 50)"; echo $?    # 137

docker run -d --name yavas --cpus=0.5 node:26-slim node -e "while(true){}"
sleep 5; docker exec yavas grep throttled /sys/fs/cgroup/cpu.stat; docker rm -f yavas
```

`Buffer.alloc` heap dışında yer ayırır. Bu yüzden heap sınırı koymuş olsan bile süreç OOM kill yiyebilir.

## Aklında kalsın

- 137 = SIGKILL, önce `OOMKilled` alanına bak.
- CPU sınırı duraklatır, ortalama bunu gizler.
- `nr_throttled / nr_periods` oranını izle.
- Heap < container sınırı.

## Tuzaklar

- 137’yi her zaman OOM saymak.
- `-Xmx`’i container sınırına eşitlemek. Metaspace ve thread stack’lerine yer kalmaz.

## Devamı sorulabilir

- 143 çıkış kodu ne demek?
- Node container’ında CPU 0,5 iken iki süreç çalıştırmak ne kazandırır?
