---
id: be-lang-stream
baslik: Stream API nasıl çalışır ve parallelStream ne zaman kullanılır?
soru_en: How does the Stream API evaluate operations? What does this code print, and when would you use a parallel stream?
konu: java
zorluk: orta
onem: sart
tur: cikti
dakika: 6
etiketler: ["java","stream","lazy-evaluation","parallel-stream"]
kaynaklar: ["sbe:be-lang-stream"]
ilgili: ["be-lang-functional","be-conc-concurrency-parallelism"]
sahip: w4
---
## Soru

Bu kod ne yazdırır? Cevabından yola çıkarak intermediate ve terminal operasyonları, lazy evaluation’ı ve `parallelStream` risklerini anlat.

```java
Stream.of("a", "bb", "ccc", "dddd")
    .filter(s -> { System.out.println("filter " + s); return s.length() > 1; })
    .map(s -> { System.out.println("map " + s); return s.toUpperCase(); })
    .findFirst()
    .ifPresent(System.out::println);
```

## İpuçları

1. `filter` tüm listeyi bitirip sonucu `map`’e mi verir, yoksa eleman eleman mı ilerler?
2. `findFirst` bir eleman bulunca hattın geri kalanına ne olur?
3. Son satırı silersen konsola ne yazılır?
4. `parallelStream` hangi thread havuzunu kullanır ve o havuzu başka kim kullanır?

## Kısa cevap

Çıktı `filter a`, `filter bb`, `map bb`, `BB`. ==Intermediate operasyonlar lazy’dir; terminal operasyon çağrılınca elemanlar hattan tek tek geçer.== `parallelStream`’i yalnızca CPU ağırlıklı, büyük ve bağımsız işlerde kullanırım.

## Cevap

### Hat nasıl akar?

`a` filtreden geçemez. `bb` geçer, hemen `map`’e girer ve `findFirst` onu alıp hattı durdurur. `ccc` ve `dddd` hiç işlenmez.

- **Intermediate:** `filter`, `map`, `flatMap`, `distinct`, `sorted`. Yeni bir stream döndürür, tek başına iş yapmaz.
- **Terminal:** `collect`, `toList`, `forEach`, `reduce`, `count`, `findFirst`. Hattı çalıştırır.

`sorted` istisnadır: sıralamak için tüm elemanları görmesi gerekir.

Stream tek kullanımlıktır. İkinci terminal çağrı `IllegalStateException` fırlatır.

### En çok kullanılanlar

```java
Map<String, Long> countByCity = users.stream()
    .filter(u -> u.getAge() >= 18)
    .collect(Collectors.groupingBy(User::getCity, Collectors.counting()));

int total = orders.stream().mapToInt(Order::getAmount).sum(); // boxing yok

List<Item> items = orders.stream()
    .flatMap(o -> o.getItems().stream())   // List<List<Item>> düzleşir
    .toList();
```

`map` bir elemana bir eleman verir. `flatMap` her elemandan bir stream alıp hepsini tek stream’de birleştirir.

`toList()` (Java 16+) değiştirilemez liste döndürür. Listeye sonradan ekleme yapacaksan `collect(Collectors.toCollection(ArrayList::new))` yaz.

### parallelStream

İşi parçalara böler ve JVM genelindeki **ortak** ForkJoinPool’da çalıştırır. Düz `stream().forEach` ise tek thread’de sırayla ilerler, eşzamanlılık örneği değildir.

Kazandırması için eleman sayısı büyük, iş CPU ağırlıklı ve elemanlar bağımsız olmalı. Kaçın:

- **HTTP ya da DB çağrısında.** ==Bloklanan iş ortak havuzu doldurur ve aynı JVM’deki diğer parallel stream’ler de bekler.== I/O için kendi executor’ını ya da virtual thread kullan.
- **Küçük listede.** Bölme ve birleştirme maliyeti kazancı yer.
- **Paylaşılan koleksiyona yazarken.** `forEach(list::add)` veri kaybettirir, `collect` kullan.

## Aklında kalsın

- Terminal operasyon yoksa hiçbir şey çalışmaz.
- Elemanlar hattan dikey geçer, adım adım değil.
- Stream tek kullanımlıktır.
- `parallelStream` ortak havuz kullanır, I/O koyma.

## Tuzaklar

- `peek` içine iş mantığı koymak. Hat kısa kesilirse çalışmaz.
- `toList()` sonucuna `add` yapıp `UnsupportedOperationException` almak.

## Devamı sorulabilir

- `reduce` ile `collect` farkı nedir?
- `groupingBy` ile her gruptan en pahalı siparişi nasıl bulursun?
