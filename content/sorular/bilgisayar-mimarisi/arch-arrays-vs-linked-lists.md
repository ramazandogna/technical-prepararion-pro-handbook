---
id: arch-arrays-vs-linked-lists
baslik: Linked list ortaya O(1) ekliyor, array neden yine de kazanıyor?
soru_en: A linked list inserts in the middle in O(1), an array in O(n). Why do arrays often win in benchmarks anyway, and when is a linked list right?
konu: bilgisayar-mimarisi
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 5
etiketler: ["array","linked-list","cpu-cache","big-o"]
kaynaklar: ["ios:arch-arrays-vs-linked-lists"]
ilgili: ["arch-cache-hierarchy-locality","js-mc-lru-cache","be-dsa-list"]
sahip: w4
---
## Soru

On binlerce elemanlık listede ortaya ekleme testini çoğu zaman array kazanır. Big-O tam tersini söylüyor gibi. Nedenini açıkla. Linked list ne zaman doğru seçimdir?

## İpuçları

1. Big-O işlem sayar, cache miss saymaz.
2. Listenin ortasına eklemek için önce ortayı bulman gerekir. O kaç adım?
3. Array’de kaydırma bitişik belleğin kopyalanmasıdır. Linked list’te her `next` nereye gider?
4. LRU cache neden linked list kullanır? Node’u nasıl buluyor?

## Kısa cevap

O(1) ekleme, node’a zaten sahipsen geçerlidir; yoksa aramak O(n)’dir ve her adım bir cache miss olabilir. Array bitişiktir, kaydırması tek bir hızlı bellek kopyasıdır. ==Varsayılan seçim array’dir; linked list, node referansını elinde tuttuğunda kazanır.==

## Cevap

### Array neden hızlı?

- Elemanlar yan yanadır. 64 byte’lık bir cache line birçok eleman taşır ve prefetcher sonrakini getirir.
- Ortaya eklemek, kalan kısmı kaydırmaktır. CPU bunu geniş komutlarla blok halinde yapar.
- Kapasite katlanarak büyür, sona ekleme ortalamada O(1)’dir.

### Linked list neden yavaş?

- Node’lar heap’e dağılır. Bir sonrakinin adresini öğrenmek için önce şimdikini okumak gerekir, yani CPU ileriyi önceden getiremez.
- Her node pointer ve nesne başlığı taşır, cache’e az node sığar.
- Her node ayrı ayrılır, GC’nin işi artar.

```text
array        [1][2][3][4][5]           tek line, tek yükleme
linked list  [1]──► ... [2]──► ... [3]   her ok ayrı bir RAM erişimi olabilir
```

### Linked list ne zaman doğru?

- **LRU cache:** `Map` anahtardan node’a götürür, çift yönlü liste node’u O(1)’de başa taşır. Arama yoktur.
- Elde tutulan referansların, başka elemanlar silinirken geçerli kalması gerekiyorsa.
- Ara sıra gelen O(n) büyütme kopyası kabul edilemiyorsa.
- Kuyruğu ortak olan değişmez listelerde (fonksiyonel diller).

### Dillerdeki karşılığı

- **Java:** `ArrayList` varsayılan olmalı. Kuyruk ya da yığın için `LinkedList` yerine `ArrayDeque` kullan.
- **JavaScript:** V8 düz sayı dizilerini bitişik saklar. Büyük kuyrukta `array.shift()` O(n) olabilir, baş indeksi tut:

```js
class Queue {
  #items = []
  #head = 0
  push(x) { this.#items.push(x) }
  shift() {
    if (this.#head === this.#items.length) return undefined
    const x = this.#items[this.#head]
    this.#items[this.#head++] = undefined          // referansı bırak
    if (this.#head > 1024 && this.#head * 2 > this.#items.length) {
      this.#items = this.#items.slice(this.#head)  // ara sıra sıkıştır
      this.#head = 0
    }
    return x
  }
}
```

## Aklında kalsın

- O(1) ekleme, yer biliniyorsa O(1)’dir.
- Bitişik bellek cache’le iyi çalışır.
- LRU, linked list’in klasik haklı kullanımıdır.
- Java’da kuyruk için `ArrayDeque`.

## Tuzaklar

- “Çok ekleme var, o zaman linked list” demek. Nereye eklendiğini ve yerin nasıl bulunduğunu sor.

## Devamı sorulabilir

- `get` ve `put`’u O(1) olan LRU cache yaz.
- Sürekli başa ekleme yapıyorsan hangi yapıyı seçersin?
