---
id: be-conc-chm
baslik: ConcurrentHashMap nasıl thread-safe olur? Bu sayaç neden yanlış sayıyor?
soru_en: How does ConcurrentHashMap achieve thread safety, and how does it differ from Hashtable and synchronizedMap? Find the bug in this counter.
konu: eszamanlilik
zorluk: orta
onem: sart
tur: hata-bul
dakika: 6
etiketler: ["java","concurrenthashmap","cas","koleksiyon"]
kaynaklar: ["sbe:be-conc-chm"]
ilgili: ["be-dsa-hashmap","be-conc-concurrent-collections","be-conc-cas-atomic"]
sahip: w4
---
## Soru

Map thread-safe, ama sayaç eksik sayıyor. Nedenini bul. Sonra `ConcurrentHashMap`’i `Hashtable` ve `Collections.synchronizedMap` ile karşılaştır.

```java
ConcurrentHashMap<String, Integer> hits = new ConcurrentHashMap<>();

void record(String path) {
  Integer old = hits.get(path);
  hits.put(path, old == null ? 1 : old + 1);
}
```

## İpuçları

1. `get` atomik, `put` atomik. İkisi birlikte atomik mi?
2. `Hashtable` her işlemde tüm map’i kilitler. Farklı anahtarlara yazan iki thread birbirini beklemeli mi?
3. Java 8+ sürümünde boş bucket ve dolu bucket farklı korunur.
4. Map’in bu iş için tek adımlık bir metodu var.

## Kısa cevap

Tek tek işlemler atomiktir, `get` ile `put`’un birleşimi değildir, bu yüzden artışlar kaybolur. ==Bileşik işlem için `merge`, `compute` ya da `computeIfAbsent` kullan.== `ConcurrentHashMap` okumada kilitlenmez, yazmada yalnız ilgili bucket’ı korur; `Hashtable` tüm map’i kilitler.

## Cevap

### Düzeltme

```java
void record(String path) {
  hits.merge(path, 1, Integer::sum);          // tek atomik adım
}

// Çok yazılan sayaçta çekişme daha az:
ConcurrentHashMap<String, LongAdder> counters = new ConcurrentHashMap<>();
counters.computeIfAbsent(path, k -> new LongAdder()).increment();
```

Aynı hata `if (!map.containsKey(k)) map.put(k, v)` biçiminde de gelir. Doğrusu `putIfAbsent(k, v)`.

### İçeride ne oluyor?

- **Okuma:** kilitsizdir, bucket dizisini ve node değerlerini volatile okur.
- **Boş bucket’a yazma:** CAS (beklenen değer hâlâ oradaysa değiştir) ile yapılır.
- **Dolu bucket’a yazma:** yalnız o bucket’ın ilk node’u `synchronized` ile kilitlenir.
- Çok çakışan bucket, `HashMap`’teki gibi ağaca dönüşür.

Java 7’de map segment’lere bölünürdü. Bu tasarım Java 8’de değişti.

### Karşılaştırma

| | `Hashtable` ve `synchronizedMap` | `ConcurrentHashMap` |
|---|---|---|
| Kilit | Tüm map | Yazılan bucket |
| Okuma | Kilitli | Kilitsiz |
| Gezinirken değişiklik | `ConcurrentModificationException` riski, elle kilit gerekir | Weakly consistent, hata vermez |
| `null` | `synchronizedMap(HashMap)` izin verir, `Hashtable` vermez | İzin vermez |

`null` yasaktır, çünkü `get(k)` null dönerse “anahtar yok” ile “değeri null” ayrılamaz. Tek thread’de `containsKey` ile bakabilirsin, eşzamanlı ortamda iki çağrı arasında durum değişebilir.

### Dikkat

- `computeIfAbsent` içinde uzun iş ya da I/O yapma. O sırada bucket kilitlidir, aynı bucket’a yazanlar bekler.
- Aynı map’i `compute` fonksiyonunun içinden güncelleme.
- `size()` başka thread’ler yazarken yaklaşık değerdir.

## Aklında kalsın

- Atomik metotların toplamı atomik değildir.
- `merge`, `compute`, `putIfAbsent` tek adımdır.
- Kilit bucket düzeyindedir, okuma kilitsizdir.
- `null` anahtar ve değer yok.

## Tuzaklar

- Map’in içindeki `ArrayList`’i de thread-safe sanmak. Map yalnız kendi yapısını korur.

## Devamı sorulabilir

- Gezinirken eklenen eleman görünür mü? (Görünebilir de görünmeyebilir de.)
- Bu sayaç birden çok instance’ta nasıl tutulur?
