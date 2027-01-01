---
id: be-conc-jmm
baslik: Java Memory Model ve happens-before nedir? Bu kod 0 yazabilir mi?
soru_en: What are the Java Memory Model and happens-before? Can this program print 0, or never finish?
konu: eszamanlilik
zorluk: zor
onem: ek
tur: hata-bul
dakika: 6
etiketler: ["java","memory-model","happens-before","volatile"]
kaynaklar: ["sbe:be-conc-jmm"]
ilgili: ["be-conc-sync-volatile","be-jvm-memory","be-lang-immutability"]
sahip: w4
---
## Soru

`reader` ve `writer` ayrı thread’lerde çalışıyor. Hangi sonuçlar mümkün? Tek kelime ekleyerek düzelt.

```java
int data = 0;
boolean ready = false;

void writer() { data = 42; ready = true; }
void reader() { while (!ready) { } System.out.println(data); }
```

## İpuçları

1. Derleyici ve CPU, tek thread’de sonucu değiştirmeyen sıralamaları değiştirebilir.
2. `reader`, `ready` değerini döngü boyunca bir kez okuyup saklarsa?
3. `volatile` yazmadan önce yapılan diğer yazmalar ne olur?

## Kısa cevap

42 yazabilir, 0 yazabilir ya da hiç bitmeyebilir. ==Happens-before ilişkisi yoksa bir thread’in yazdığını diğerinin göreceğine dair garanti de yoktur.== `ready` alanını `volatile` yapmak hem bayrağı hem ondan önce yazılan `data`’yı görünür kılar.

## Cevap

### Neler olabilir?

- **42:** beklediğin sonuç.
- **0:** `ready = true`, `data = 42`’den önce görünür hale gelmiştir.
- **Sonsuz döngü:** JIT, `ready` değişmiyor sanıp okumayı döngünün dışına almıştır.

Java Memory Model (JMM), bir yazmanın başka thread’e ne zaman görünmek **zorunda** olduğunu tanımlar. Garanti yoksa kod bin kez doğru çalışıp başka işlemcide bozulabilir.

### Düzeltme

```java
int data = 0;
volatile boolean ready = false;
```

```text
data = 42 ─► ready = true (volatile yazma)
                    │ happens-before
                    ▼
             ready okundu, true ─► data okunur: 42
```

### Happens-before kuralları

- Aynı thread’de önce yazılan satır, sonrakinden önce gelir.
- Bir kilidi bırakmak, aynı kilidin sonraki alınışından önce gelir.
- `volatile` yazma, onu gören okumadan önce gelir.
- `thread.start()`, thread’in ilk işinden önce gelir.
- Thread’in son işi, `join()`’in dönüşünden önce gelir.

İlişki zincirlenir. `data` bu yüzden `volatile` olmadan da görünür.

### Safe publication

Nesneyi başka thread’e güvenle vermek demektir. Yolları: `volatile` alan, aynı kilit, static ilklendirici, concurrent koleksiyon. `final` alanların ek garantisi vardır: constructor bittikten sonra nesneyi gören herkes onları doğru görür, yeter ki constructor `this`’i dışarı sızdırmasın.

Günlük kodda JMM’yi elle düşünmek yerine `ConcurrentHashMap`, `BlockingQueue` ve immutable nesne kullan. ==Bu araçlar happens-before garantisini içlerinde taşır.==

## Aklında kalsın

- Garanti, happens-before ilişkisinden gelir.
- `volatile` kendinden önceki yazmaları da görünür kılar.
- `final` alanlar güvenle yayınlanır.

## Tuzaklar

- “Testte çalıştı” demek. Bu hatalar donanıma ve JIT’e göre ortaya çıkar.
- Döngüye `System.out.println` koyunca düzelmesine güvenmek. İçindeki kilit sorunu yalnız gizler.

## Devamı sorulabilir

- Double-checked locking’i JMM ile açıkla.
- `long` alanına `volatile` olmadan yazmak neden özel bir durumdur?
