---
id: cs-warm-merge-meeting-slots
baslik: Çakışan takvim aralıklarını nasıl birleştirirsin?
soru_en: Merge any overlapping or touching busy slots and return them sorted.
konu: algoritma
zorluk: orta
onem: iyi
tur: kod
dakika: 12
etiketler: ["intervals","sorting","greedy"]
kaynaklar: ["ios:cs-warm-merge-meeting-slots"]
ilgili: ["alg-meeting-rooms","be-dsa-patterns"]
sahip: w2
---
## Soru

Takvim API’si dolu saatleri `[başlangıç, bitiş]` dakika çiftleri olarak, sırasız veriyor. Çakışan ya da **birbirine değen** aralıkları birleştir, sıralı döndür.

```ts
mergeSlots([[540, 600], [570, 630], [720, 780], [630, 660]])
// [[540, 660], [720, 780]]
```

## İpuçları

1. Hangi işlem çakışan aralıkları yan yana getirir?
2. Başlangıca göre sıralayınca her aralığı yalnızca **son birleştirilenle** karşılaştırman yeter.
3. Bir aralık öncekinin tamamen içindeyse bitiş ne olmalı?
4. `start <= last[1]` ise uzat, değilse yeni aralık aç.

## Kısa cevap

Başlangıca göre sıralar, tek geçişte ya son aralığı uzatır ya yenisini açarım. ==Sıralamadan sonra bir aralık yalnızca son birleştirilen aralıkla çakışabilir.== Zaman O(n log n), çünkü sıralama baskındır.

## Cevap

### Desen: sırala ve süpür

Bütün çiftleri karşılaştırmak O(n²). Sıralama bunu tek geçişe indirir.

```ts
type Slot = [start: number, end: number]

function mergeSlots(slots: readonly Slot[]): Slot[] {
  const sorted = [...slots].sort((a, b) => a[0] - b[0])
  const merged: Slot[] = []
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1]
    if (last && start <= last[1]) last[1] = Math.max(last[1], end)
    else merged.push([start, end]) // yeni çift, girdiye dokunma
  }
  return merged
}
```

### Üç ayrıntı

- **`Math.max`:** `[540, 700]` ardından `[560, 600]` gelirse doğrudan `end` yazmak aralığı kısaltır.
- **`<=` mi `<` mi?** ==Değen aralıkların birleşip birleşmeyeceği bir iş kuralıdır, sor.== Burada birleşmeleri istendi.
- **Kopya:** `sort` diziyi yerinde değiştirir. Çiftin kendisini de yeniden oluşturmazsan `last[1]` ataması çağıranın verisini bozar.

Zaman O(n log n), bellek O(n).

### Boş saatleri bulmak

Birleştirdikten sonra aralarda kalan boşluklar serbest zamandır:

```ts
function freeSlots(busy: readonly Slot[], dayStart: number, dayEnd: number): Slot[] {
  const free: Slot[] = []
  let cursor = dayStart
  for (const [start, end] of mergeSlots(busy)) {
    if (start >= dayEnd) break
    if (start > cursor) free.push([cursor, start])
    cursor = Math.max(cursor, end)
  }
  if (cursor < dayEnd) free.push([cursor, dayEnd])
  return free
}
```

## Aklında kalsın

- Aralık sorusunda ilk adım: başlangıca göre sırala.
- Yalnızca son birleştirilenle karşılaştır.
- İç içe aralık için `Math.max`.
- Değen aralık kuralını sor.

## Tuzaklar

- Karşılaştırıcısız `sort()`. Çiftler string’e çevrilir.
- Girdi çiftlerini değiştirmek.

## Devamı sorulabilir

- Zaten birleşik ve sıralı bir listeye yeni aralığı O(n)’de nasıl eklersin?
- Aynı anda kaç toplantı odası gerekir?
