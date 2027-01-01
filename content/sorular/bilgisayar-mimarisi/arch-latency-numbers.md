---
id: arch-latency-numbers
baslik: Bu beş işlemi en hızlıdan en yavaşa sırala
soru_en: Order these five operations from fastest to slowest and give a rough magnitude for each.
konu: bilgisayar-mimarisi
zorluk: kolay
onem: ek
tur: cikti
dakika: 4
etiketler: ["latency","tahmin","sistem-tasarimi"]
kaynaklar: ["ios:arch-latency-numbers"]
ilgili: ["arch-cache-hierarchy-locality","arch-ssd-vs-hdd","sd-interview-framework"]
sahip: w4
---
## Soru

Sırala ve her birine yaklaşık süre ver:

1. Aynı veri merkezinde ağ gidiş dönüşü
2. L1 cache okuması
3. Tokyo ile ABD batı yakası arasında gidiş dönüş
4. RAM okuması
5. NVMe SSD’den rastgele 4 KB okuma

## İpuçları

1. Onun kuvvetleriyle düşün: ns, 100 ns, 100 µs, ms, 100 ms.
2. Kesin sayı beklenmez, doğru büyüklük beklenir.
3. Veri merkezi içindeki ağ mı, yerel NVMe mi daha hızlı? En çok karıştırılan yer burası.

## Kısa cevap

2, 4, 5, 1, 3: L1 (~1 ns), RAM (~100 ns), NVMe (~20 ile 100 µs), veri merkezi içi (~0,5 ms), Pasifik ötesi (~100 ms). ==Önemli olan sayı değil, aradaki kat farkıdır.==

## Cevap

### Tablo

| İşlem | Yaklaşık süre |
|---|---|
| L1 cache | 1 ns |
| Yanlış dal tahmini | 5 ns |
| RAM | 100 ns |
| RAM’den sıralı 1 MB | 50 ile 250 µs |
| NVMe’den rastgele 4 KB | 20 ile 100 µs |
| SSD’den sıralı 1 MB | 0,2 ile 1 ms |
| Veri merkezi içi gidiş dönüş | 0,5 ms |
| HDD kafa hareketi | 5 ile 10 ms |
| Tokyo, ABD batı yakası gidiş dönüş | 100 ile 120 ms |

Değerler donanıma göre değişir. Mülakatta “büyüklük olarak” demen yeterli ve doğrudur.

### İnsan ölçeğinde

L1 okuması 1 saniye sürseydi RAM yaklaşık 2 dakika, veri merkezi içi istek yaklaşık 6 gün, Pasifik ötesi istek yaklaşık 3 yıl sürerdi.

### Nasıl kullanılır?

**Kaba hesap:** bir istek sırayla 10 veritabanı sorgusu atıyor. Aynı bölgede sorgu 1 ms ise 10 ms eder. Veritabanı başka kıtadaysa 10 × 100 ms = 1 saniye. ==Kod aynı, yavaşlatan mesafe ve sıralı turlardır.==

Çıkan kararlar:

- Turları azalt: birleştir, batch yap, bağımsızları paralel gönder.
- Hesabı verinin yanına koy.
- Japonya’daki kullanıcıya statik içeriği CDN’den ver. Yeni bir HTTPS bağlantısı, ilk cevaptan önce birkaç gidiş dönüş ister.

## Aklında kalsın

- RAM, L1’den ~100 kat yavaş.
- Veri merkezi içi ağ, RAM’den ~1000 kat yavaş.
- Kıtalar arası tur ~100 ms.

## Tuzaklar

- Tabloyu ezberleyip tasarım sorusunda hiç kullanmamak.

## Devamı sorulabilir

- 200 ms hedefi olan bir sayfada kaç sıralı API çağrısına izin verirsin?
- Redis’i aynı veri merkezine koymak hangi sayıyı değiştirir?
