---
id: os-process-vs-thread
baslik: Process ile thread arasındaki fark nedir, hangisini ne zaman seçersin?
soru_en: What is the difference between a process and a thread? When would you choose multiple processes over multiple threads?
konu: isletim-sistemi
zorluk: kolay
onem: sart
tur: karsilastirma
dakika: 5
etiketler: ["process","thread","node","java"]
kaynaklar: ["ios:os-process-vs-thread","sbe:be-conc-thread-process"]
ilgili: ["os-concurrency-parallelism-scheduling","os-stack-vs-heap","be-conc-virtual-threads","os-process-states-zombie"]
sahip: w4
---
## Soru

Process ve thread neye sahiptir, neyi paylaşır? Ne zaman birden çok process, ne zaman birden çok thread seçersin? Cevabını Node.js, Java ve Chrome ile örnekle.

## İpuçları

1. Her birinin kendine ait olanını ve paylaştığını iki sütuna yaz.
2. Biri çökerse diğerine ne olur?
3. Paylaşılan bellek iletişimi ucuzlatır, ama yeni bir sorun doğurur. Hangisi?
4. Chrome her site için neden ayrı process açar?

## Kısa cevap

Process, kendi adres alanı olan, çalışan bir programdır. Thread, process içindeki yürütme birimidir: belleği paylaşır ama kendi stack’i ve register’ları vardır. ==İzolasyon gerekiyorsa process, ucuz paylaşımlı paralellik gerekiyorsa thread seçilir.==

## Cevap

### Kim neye sahip?

| | Process | Thread |
|---|---|---|
| Bellek | Kendi sanal adres alanı | Process’in heap’ini paylaşır, stack’i ayrı |
| Açma ve geçiş maliyeti | Yüksek | Düşük |
| İletişim | Pipe, socket, shared memory | Ortak değişken |
| Çökme | Yalnız kendisi | Geçersiz bellek erişimi tüm process’i düşürür |
| Risk | Veri taşıma maliyeti | Race condition, senkronizasyon ister |

Linux’ta `fork` belleği hemen kopyalamaz. Sayfalar ortak kalır, biri yazınca o sayfa kopyalanır. Buna copy-on-write denir.

### Seçim

- **Process:** güvenmediğin kodu çalıştırıyorsan, yetkiler ayrılacaksa, birinin çökmesi diğerlerini etkilememeliyse.
- **Thread:** kod senin ve parçalar aynı veriyle yoğun çalışıyorsa.

### Gerçek örnekler

- **Chrome:** siteleri ayrı renderer process’lerinde çalıştırır. Bir sekme çökünce tarayıcı ayakta kalır.
- **Node.js:** JavaScript’in tek ana thread’de çalışır. Arkada libuv thread pool ve V8’in yardımcı thread’leri vardır. `worker_threads` gerçek thread’tir ama her birinin kendi V8 heap’i olur, bellek yalnız `SharedArrayBuffer` ile paylaşılır. `cluster` ve `child_process` ayrı process açar.
- **Java:** tek process, çok thread. Thread’ler heap’i paylaştığı için `synchronized` gibi araçlara ihtiyaç duyar.
- **Container:** küçük bir VM değildir. Namespace ile görüşü, cgroup ile kaynağı sınırlanmış sıradan process’tir.

```bash
ps -eLf | grep node        # Linux: her satır bir thread
ls /proc/<pid>/task | wc -l  # process’in thread sayısı
```

“Node tek thread’lidir” derken kastedilen JavaScript’tir. Bu komut birden çok thread gösterir.

### Concurrency ve parallelism

Concurrency birden çok işi aynı dönemde ilerletmektir, tek çekirdekte de olur. Parallelism işleri farklı çekirdeklerde aynı anda yürütmektir. Rob Pike’ın özeti: concurrency çok şeyle **ilgilenmek**, parallelism çok şeyi aynı anda **yapmaktır**.

## Aklında kalsın

- Process izole, thread paylaşımlı.
- Her thread’in kendi stack’i var, heap ortak.
- Paylaşılan bellek hız verir, senkronizasyon ister.
- Container bir process’tir.

## Tuzaklar

- “Her thread’in kendi heap’i var” demek. Java’da ortaktır. Node worker’ları istisnadır, çünkü her worker ayrı bir V8 isolate’tir.

## Devamı sorulabilir

- `fork()` ne yapar, ardından neden çoğu zaman `exec()` gelir?
- CPU ağırlıklı bir işi Node’da nereye taşırsın?
