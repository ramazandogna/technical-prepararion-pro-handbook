---
id: os-concurrency-parallelism-scheduling
baslik: Concurrency ve parallelism farkı nedir? Context switch neye mal olur?
soru_en: Explain concurrency vs parallelism. How does an OS scheduler decide what runs, and what does a context switch cost?
konu: isletim-sistemi
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["concurrency","parallelism","scheduling","context-switch","linux"]
kaynaklar: ["ios:os-concurrency-parallelism-scheduling","repo:software-engineering-roadmap/gates/05-os-concurrency.md"]
ilgili: ["os-process-vs-thread","be-conc-concurrency-parallelism","os-io-models-epoll"]
sahip: w4
---
## Soru

İki kavramı ayır. Sonra scheduler’ın sıradaki thread’i nasıl seçtiğini ve context switch’in maliyetini anlat. Aynı CPU işini 1000 thread’e bölmek neden 8 thread’den yavaş olabilir?

## İpuçları

1. Biri işin yapısıyla, diğeri aynı andaki yürütmeyle ilgili.
2. Çekirdek bir thread’den CPU’yu zorla nasıl geri alır? Timer interrupt’ı düşün.
3. Register’ları kaydetmek ucuzdur. Geçişten sonra cache’te kimin verisi vardır?
4. Sekiz çekirdekte aynı anda kaç CPU işi ilerler?

## Kısa cevap

Concurrency işleri iç içe ilerletmek, parallelism aynı anda yürütmektir. Scheduler thread’lere sırayla kısa süre verir ve süre dolunca CPU’yu geri alır. ==Context switch’in asıl maliyeti register kaydetmek değil, sonrasında soğuyan CPU cache’idir.==

## Cevap

### İki kavram

```text
Concurrency, 1 çekirdek    A A B B A B A
Parallelism, 2 çekirdek    A A A A
                           B B B B
```

Node event loop’u binlerce isteği concurrent yönetir ama JavaScript’i paralel çalıştırmaz. Sekiz çekirdekte sekiz worker ise paraleldir.

Kanıtı basittir: dört adet 1 saniyelik HTTP isteği `Promise.all` ile yaklaşık 1 saniye sürer. Dört adet 1 saniyelik hesaplama aynı yöntemle 4 saniye sürer, çünkü hepsi tek thread’i paylaşır.

### Scheduler

- Çalışmaya hazır thread’ler çekirdek başına bir kuyrukta bekler.
- Preemptive çalışır: timer interrupt ile süresi dolan thread durdurulur.
- Linux uzun süre CFS kullandı. 6.6 çekirdeğinden beri EEVDF kullanıyor. İkisi de CPU’yu `nice` ağırlığına göre adil paylaştırır, EEVDF gecikmeyi de gözetir.
- I/O bekleyen thread kuyrukta yer kaplamaz, uyandığında çabuk sıra alır.

### Context switch maliyeti

1. Mevcut thread’in register’ları, program counter’ı ve stack pointer’ı kaydedilir.
2. Yeni thread’inkiler yüklenir.
3. Process de değişiyorsa adres alanı değişir ve TLB (adres çevirilerinin cache’i) etkilenir.

Doğrudan maliyet mikrosaniye düzeyindedir. Gizli maliyet, yeni thread’in verisini cache’e baştan doldurmasıdır.

### Neden 1000 thread daha yavaş?

Sekiz çekirdekte aynı anda sekiz CPU işi ilerler. Kalan 992 thread işe yardım etmez, yalnız geçiş sayısını ve stack belleğini artırır. ==CPU işinde çekirdek sayısını aşan thread kazandırmaz.==

```bash
vmstat 1          # cs sütunu: saniyedeki context switch
pidstat -w 1      # process başına gönüllü ve zorunlu geçişler
```

Gönüllü geçiş (`cswch/s`) I/O beklemeyi, zorunlu geçiş (`nvcswch/s`) CPU için yarışı gösterir.

Binlerce I/O bağlantısında thread başına bağlantı pahalıdır. Event loop, virtual thread ve goroutine çok işi az sayıda thread’e bu yüzden dağıtır.

## Aklında kalsın

- Concurrency yapı, parallelism eşzamanlı yürütme.
- Tek çekirdekte concurrency olur, parallelism olmaz.
- Gizli maliyet soğuk cache ve TLB’dir.
- CPU işi için thread sayısı çekirdek sayısı civarındadır.

## Tuzaklar

- `async/await` kodunun paralel çalıştığını söylemek.
- Thread sayısını ölçmeden artırmak.

## Devamı sorulabilir

- `nice` değeri ne yapar?
- I/O ağırlıklı işte thread sayısını nasıl seçersin?
