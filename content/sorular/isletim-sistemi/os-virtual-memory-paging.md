---
id: os-virtual-memory-paging
baslik: Virtual memory ve page fault nedir? Container neden OOM-killed olur?
soru_en: What is virtual memory and what is a page fault? Why can a container be OOM-killed while the host still has free RAM?
konu: isletim-sistemi
zorluk: orta
onem: sart
tur: kavram
dakika: 7
etiketler: ["virtual-memory","paging","docker","oom","node"]
kaynaklar: ["ios:os-virtual-memory-paging"]
ilgili: ["arch-ram-vs-storage-page-cache","os-stack-vs-heap","os-cgroup-cpu-throttling"]
sahip: w4
---
## Soru

Virtual memory’nin ne sağladığını ve paging’in nasıl çalıştığını anlat. Sonra şu durumu açıkla: host’ta boş RAM varken container’ın exit code 137 ile ölüyor.

## İpuçları

1. Her process kendi adres alanını görür. Adresi fiziksel RAM’e çeviren donanım hangisi?
2. Ayrılan bellek ilk dokunuşa kadar gerçekten RAM kaplar mı?
3. Page fault her zaman hata değildir. Diske gidilip gidilmediğine göre ikiye ayır.
4. 137 = 128 + 9. Sinyal 9 hangisi, limiti kim koydu?

## Kısa cevap

Virtual memory her process’e kendi adres alanını verir, MMU bu adresleri page table ile fiziksel belleğe çevirir. Page fault, erişilen sayfanın henüz eşlenmemiş olmasıdır. ==Container’ı host’un boş RAM’i değil, kendi cgroup bellek limiti öldürür.==

## Cevap

### Adres çevirisi

Bellek sayfalara bölünür, çoğu sistemde 4 KB. Kernel her process için bir page table tutar, TLB son çevirileri saklar. Kazançlar:

- **İzolasyon:** bir process diğerinin belleğine ulaşamaz.
- **Geç ayırma:** `malloc` yalnızca adres ayırır, fiziksel sayfa ilk yazmada verilir.
- **Paylaşım:** ortak kütüphaneler ve `fork` sonrası copy-on-write.
- **`mmap`** ile dosyayı bellek gibi okuma ve **swap**.

Bu yüzden iki ölçü farklıdır: **VSZ** ayrılan sanal adres toplamı, **RSS** gerçekten RAM’de duran kısımdır. Büyük VSZ tek başına sorun değildir.

### Page fault türleri

| Tür | Ne oldu | Maliyet |
|---|---|---|
| Minor | Sayfa RAM’de ama eşlenmemiş | Düşük |
| Major | Sayfa diskten okunacak | Çok yüksek |
| Geçersiz | Adres process’e ait değil | `SIGSEGV`, process ölür |

Sürekli major fault varsa sistem iş yapmak yerine sayfa taşır. Buna thrashing denir, `vmstat 1` çıktısında `si` ve `so` sütunları yükselir.

### Container neden öldü?

`docker run -m 512m` ya da Kubernetes `limits.memory`, process’i bellek limitli bir cgroup’a koyar. Kullanım limite dayanır ve kernel geri alınabilir sayfaları boşaltarak yer açamazsa OOM killer o cgroup’tan bir process’i `SIGKILL` ile öldürür. Exit code 128 + 9 = 137 olur.

```bash
docker inspect --format '{{.State.OOMKilled}}' api
docker stats api
cat /sys/fs/cgroup/memory.max       # cgroup v2, container içinde
cat /sys/fs/cgroup/memory.current
cat /sys/fs/cgroup/memory.events    # oom_kill sayacı
```

cgroup hesabına page cache ve kernel belleği de girer, bu yüzden `top`’taki RSS ile aynı çıkmaz.

### Çözüm

- Node’da `--max-old-space-size` değerini limitin altında tut. `Buffer` ve native bellek V8 heap’inin dışındadır, onlara pay bırak.
- Java’da `-XX:MaxRAMPercentage` kullan, metaspace ve thread stack’lerini hesaba kat.
- Büyük dosyayı belleğe almak yerine stream et.
- Limiti artırmadan önce leak olup olmadığını ölç.

## Aklında kalsın

- MMU çevirir, page table tutar, TLB hızlandırır.
- Minor fault ucuz, major fault pahalı.
- Exit 137 = `SIGKILL`, çoğu zaman OOM.
- Limit cgroup’a aittir, host’a değil.

## Tuzaklar

- Virtual memory’yi swap ile aynı şey sanmak.
- `OOMKilled` olunca uygulama log’unda hata aramak. `SIGKILL` yakalanamaz, log yazılmaz.

## Devamı sorulabilir

- Huge page ne zaman işe yarar?
- OOM killer kurbanı nasıl seçer? (`oom_score`)
