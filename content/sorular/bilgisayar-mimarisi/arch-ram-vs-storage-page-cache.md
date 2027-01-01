---
id: arch-ram-vs-storage-page-cache
baslik: Sunucuda 300 MB “free” RAM kaldı. Bellek bitiyor mu?
soru_en: What is the difference between RAM and storage? A 16 GB PostgreSQL server shows only 300 MB free: is it running out of memory?
konu: bilgisayar-mimarisi
zorluk: kolay
onem: iyi
tur: kavram
dakika: 5
etiketler: ["ram","page-cache","linux","postgresql"]
kaynaklar: ["ios:arch-ram-vs-storage-page-cache"]
ilgili: ["os-virtual-memory-paging","arch-ssd-vs-hdd","arch-latency-numbers"]
sahip: w4
---
## Soru

16 GB’lık PostgreSQL sunucusunda `free -h` şunu gösteriyor. Endişelenir misin? RAM ile disk arasındaki farkı da açıkla.

```text
        total   used   free   shared  buff/cache  available
Mem:     15Gi  4.1Gi  300Mi    210Mi        11Gi       10Gi
```

## İpuçları

1. Linux boş duran RAM’i boş bırakmaz. Ne için kullanır?
2. O bellek bir programa gerekince geri alınabilir mi?
3. Tabloda bunu özetleyen bir sütun var.

## Kısa cevap

Hayır. Linux boştaki RAM’i dosya içeriğini saklamak için kullanır, buna page cache denir ve gerektiğinde geri verilir. ==`free` değil `available` sütununa bakılır, burada 10 GB var.==

## Cevap

### RAM ve disk

| | RAM | SSD |
|---|---|---|
| Elektrik kesilince | Silinir | Kalır |
| Gecikme | ~100 ns | ~20 ile 100 µs |
| Erişim | Byte byte | Blok blok |
| Kapasite | GB’lar | TB’lar |

CPU diskteki veri üzerinde doğrudan çalışamaz, önce RAM’e alınmalıdır.

### Page cache

Dosya okununca içeriği RAM’de kalır, ikinci okuma diske gitmez. Yazmalar da önce buraya düşer, sonra diske aktarılır. Program bellek isteyince kernel temiz sayfaları atar.

### Gerçek bellek sıkıntısı nasıl görünür?

- `available` düşük ve düşmeye devam ediyor.
- `vmstat 1` çıktısında `si` ve `so` sıfırdan büyük: swap kullanılıyor.
- `dmesg -T | grep -i oom`: kernel process öldürmüş.

`echo 3 > /proc/sys/vm/drop_caches` çözüm değildir. Cache’i boşaltır, sonraki okumalar diske gider ve sunucu yavaşlar.

### PostgreSQL

PostgreSQL kendi cache’ini de tutar: `shared_buffers`. Resmi belge ayrı veritabanı sunucusunda RAM’in %25’ini başlangıç değeri olarak önerir. Kalanı page cache’e yarar. `effective_cache_size` bellek ayırmaz, planlayıcıya toplam ne kadar cache bekleyebileceğini söyler.

==Sık kullanılan veri RAM’e sığıyorsa veritabanı hızlıdır.== Veri büyüyüp sığmaz olunca aynı sorgular birden yavaşlar. Çözüm her zaman daha hızlı disk değildir: eksik index’i ekle, eski veriyi ayır ya da RAM artır.

## Aklında kalsın

- `available` önemli, `free` değil.
- Page cache geri alınabilir.
- Sıkıntının işareti swap ve OOM kaydıdır.

## Tuzaklar

- Monitoring alarmını `free` değerine kurmak. Sürekli yanlış alarm verir.

## Devamı sorulabilir

- `fsync` page cache’i neden umursar?
- Container’ın bellek sayacına page cache dahil midir?
