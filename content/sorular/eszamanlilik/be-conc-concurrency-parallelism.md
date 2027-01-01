---
id: be-conc-concurrency-parallelism
baslik: Thread pool boyutunu nasıl seçersin?
soru_en: What are I/O-bound and CPU-bound tasks, and how do you size a thread pool for each?
konu: eszamanlilik
zorluk: orta
onem: iyi
tur: kavram
dakika: 5
etiketler: ["java","thread-pool","io-bound","cpu-bound","hikaricp"]
kaynaklar: ["sbe:be-conc-concurrency-parallelism"]
ilgili: ["arch-cpu-vs-io-bound","be-conc-executor","be-conc-virtual-threads","be-data-connection-pool"]
sahip: w4
---
## Soru

8 çekirdekli makinede iki işin var: resim küçültme ve 90 ms HTTP cevabı bekleyip 10 ms hesap yapan bir iş. Her biri için kaç thread açarsın? Tomcat’te 200 thread, Hikari’de 10 bağlantı varsa ne olur?

## İpuçları

1. CPU işi çekirdeği hiç bırakmaz. Dokuzuncu thread ne kazandırır?
2. İkinci iş süresinin yüzde kaçında CPU’yu boş bırakıyor?
3. Zincirin en dar halkası hangisi?

## Kısa cevap

CPU-bound işte havuz yaklaşık çekirdek sayısıdır. I/O-bound işte başlangıç formülü çekirdek × (1 + bekleme / hesap), burada 8 × (1 + 90/10) = 80. ==Formül yalnızca başlangıçtır, son sayıyı yük testi ve en dar kaynak belirler.==

## Cevap

### İki tür iş

- **CPU-bound:** sürekli hesaplar. Şifreleme, resim, büyük JSON. Fazla thread yalnız context switch ekler.
- **I/O-bound:** çoğunlukla bekler. Veritabanı, HTTP, disk, kuyruk. Thread beklerken CPU’yu başkası kullanabilir.

```java
int cores = Runtime.getRuntime().availableProcessors();

ExecutorService cpuPool = new ThreadPoolExecutor(
    cores, cores, 0, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(1000), new ThreadPoolExecutor.CallerRunsPolicy());
```

`availableProcessors()` container’ın CPU limitini dikkate alır.

Örnek ayrımı net tut: `list.stream().forEach(...)` eşzamanlılık değildir, tek thread’de sırayla çalışır. Birden çok HTTP işini `ExecutorService`’e vermek concurrency, büyük bir hesabı `parallelStream` ile bölmek parallelism örneğidir.

### En dar kaynak

200 Tomcat thread’i istek alır, 10 veritabanı bağlantısı vardır. Her istek sorgu atıyorsa aynı anda yalnız 10’u ilerler, 190’ı bağlantı bekler. ==Thread’i artırmak kuyruğu uzatır, kapasiteyi değil.== Sırasıyla bak: bağlantı ne kadar süre tutuluyor, sorgu yavaş mı, transaction içinde HTTP çağrısı var mı?

### Virtual thread

Java 21+ ile I/O işi için havuz boyutu hesaplamazsın, her işe bir virtual thread verirsin. Dış kaynağı korumak için sınırı `Semaphore` ile koyarsın. CPU işi için sabit havuz kuralı aynen geçerlidir.

### Nasıl ölçersin?

Yük testinde havuzu kademeli artır ve şunlara bak: aktif thread, kuyruk uzunluğu, throughput, p99. Throughput artmayı bırakıp p99 yükselmeye başladığı nokta sınırdır.

## Aklında kalsın

- CPU işi: çekirdek sayısı.
- I/O işi: bekleme oranına göre daha fazla, ya da virtual thread.
- Sistem en dar kaynak kadar hızlıdır.

## Tuzaklar

- I/O ve CPU işini aynı havuza koymak. Biri diğerini aç bırakır.

## Devamı sorulabilir

- Hikari havuzunu 10’dan 200’e çıkarmak neden veritabanını yavaşlatabilir?
- Node’da bu soru nasıl değişir?
