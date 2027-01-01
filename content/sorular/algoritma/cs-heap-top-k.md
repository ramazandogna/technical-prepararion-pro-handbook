---
id: cs-heap-top-k
baslik: JavaScript’te heap yokken en sık geçen k elemanı nasıl bulursun?
soru_en: Return the k most frequent elements. JavaScript has no built-in heap, so what would you do?
konu: algoritma
zorluk: orta
onem: iyi
tur: kod
dakika: 18
etiketler: ["heap","priority-queue","hash-map","bucket-sort"]
kaynaklar: ["ios:cs-heap-top-k"]
ilgili: ["be-dsa-queue-deque","alg-median-stream","alg-merge-k-sorted","cs-warm-first-unique-char"]
sahip: w2
---
## Soru

Bir sayı dizisindeki en sık geçen `k` elemanı döndür. JavaScript’te hazır heap yok. Seçeneklerini ve maliyetlerini söyle, birini yaz.

## İpuçları

1. İlk adım hep aynı: her değerin kaç kez geçtiğini `Map` ile say.
2. Adetlere göre sıralamak ne kadar sürer?
3. Boyutu k ile sınırlı bir **min**-heap tut. Dolunca hangisini atmalısın?
4. Bir değer en fazla n kez geçebilir. Adedi index olarak kullanabilir misin?

## Kısa cevap

Önce sayarım, sonra seçerim: sıralama O(m log m), k boyutlu min-heap O(m log k), adede göre kovalama O(n). ==Min-heap’in tepesi elde tutulanların en zayıfıdır, bu yüzden k’yi aşınca atılacak eleman hep tepededir.== Mülakatta en kısa doğru olanla başlar, heap istenirse yazarım.

## Cevap

n dizi boyu, m farklı değer sayısı.

| Yol | Zaman | Ne zaman? |
| --- | --- | --- |
| Adede göre sırala | O(n + m log m) | varsayılan, en kısa |
| k boyutlu min-heap | O(n + m log k) | k, m’den çok küçük ya da veri akışı |
| Adede göre kova | O(n) | dizi bellekte |

### Kova yöntemi

```ts
function topKFrequent(nums: readonly number[], k: number): number[] {
  const freq = new Map<number, number>()
  for (const n of nums) freq.set(n, (freq.get(n) ?? 0) + 1)

  const buckets: number[][] = Array.from({ length: nums.length + 1 }, () => [])
  for (const [value, f] of freq) buckets[f].push(value)

  const out: number[] = []
  for (let f = nums.length; f > 0 && out.length < k; f--) out.push(...buckets[f])
  return out.slice(0, k)
}
```

### Küçük bir heap

Heap, dizide tutulan bir ağaçtır. `i` düğümünün çocukları `2i + 1` ve `2i + 2`, ebeveyni `(i - 1) >> 1`.

```ts
class MinHeap<T> {
  private items: T[] = []
  constructor(private readonly score: (item: T) => number) {}

  get size(): number { return this.items.length }
  peek(): T | undefined { return this.items[0] }

  push(item: T): void {
    const a = this.items
    a.push(item)
    let i = a.length - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (this.score(a[p]) <= this.score(a[i])) break
      ;[a[p], a[i]] = [a[i], a[p]]
      i = p
    }
  }

  pop(): T | undefined {
    const a = this.items
    if (a.length === 0) return undefined
    const top = a[0]
    const last = a.pop()!
    if (a.length > 0) {
      a[0] = last
      let i = 0
      while (true) {
        let m = i
        for (const c of [2 * i + 1, 2 * i + 2]) {
          if (c < a.length && this.score(a[c]) < this.score(a[m])) m = c
        }
        if (m === i) break
        ;[a[m], a[i]] = [a[i], a[m]]
        i = m
      }
    }
    return top
  }
}

function topKWithHeap(nums: readonly number[], k: number): number[] {
  const freq = new Map<number, number>()
  for (const n of nums) freq.set(n, (freq.get(n) ?? 0) + 1)
  const heap = new MinHeap<[value: number, count: number]>(([, count]) => count)
  for (const entry of freq) {
    heap.push(entry)
    if (heap.size > k) heap.pop()
  }
  const out: number[] = []
  while (heap.size > 0) out.push(heap.pop()![0])
  return out.reverse() // en sıktan aza
}
```

`push` ve `pop` O(log n), `peek` O(1).

### Mülakatta

==Hazır heap olmadığını açıkça söyle ve hangi sürümü istediklerini sor.== Sınıfı ezbere yazmak yerine "`push`, `pop`, `peek` veren bir heap varsayıyorum" demek çoğu zaman kabul görür. Java’da `PriorityQueue`, Python’da `heapq` hazırdır.

## Aklında kalsın

- Say, sonra seç.
- En büyük k için min-heap.
- Adet en fazla n: kova yöntemi O(n).
- Çocuklar `2i+1`, `2i+2`.

## Tuzaklar

- En büyük k için max-heap’e her şeyi koymak. O(m) bellek ve daha çok iş.
- Eşit adetlerde hangisinin seçileceğini sormamak.

## Devamı sorulabilir

- Veri bitmeyen bir akışsa adetleri nasıl tutarsın?
- k. en büyük elemanı quickselect ile nasıl bulursun?
