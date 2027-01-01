---
id: js-promise-pool
baslik: Aynı anda en fazla N istek çalıştıran bir fonksiyon nasıl yazılır?
soru_en: Implement mapWithConcurrency(items, limit, fn) with at most limit calls in flight and results in input order.
konu: javascript
zorluk: zor
onem: iyi
tur: kod
dakika: 15
etiketler: ["promise","concurrency","async"]
kaynaklar: ["ios:js-promise-pool"]
ilgili: ["js-async-foreach-bug","js-mc-promise-all","js-mc-fetch-retry-timeout"]
sahip: w2
---
## Soru

`mapWithConcurrency(items, limit, fn)` yaz. Async `fn` her eleman için çalışsın, aynı anda en fazla `limit` çağrı sürsün, sonuçlar girdi sırasında dönsün. Hata olunca ne yapacağını da söyle.

## İpuçları

1. Listeyi `limit` büyüklüğünde parçalara bölüp her parçayı beklemek kolaydır. Parçadaki en yavaş iş diğer yerleri neden boş bırakır?
2. `limit` tane async worker başlat. Her biri sıradaki index’i alsın, işi bitirsin, yenisini istesin.
3. `const i = next++` senkrondur. İki worker aynı index’i alabilir mi?
4. Sonucu `results[i]` yerine yaz. Hata olunca `next = items.length` yaparsan yeni iş başlamaz.

## Kısa cevap

Ortak bir sayaçtan iş alan `limit` tane async worker başlatırım. ==Index almak senkron olduğu için iki worker aynı işi alamaz.== Sonuçları index’e yazdığım için sıra korunur.

## Cevap

### Kod

```ts
async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError('limit en az 1 olmalı')
  const results = new Array<R>(items.length)
  let next = 0

  async function worker(): Promise<void> {
    while (next < items.length) {
      const i = next++ // senkron, yarış yok
      try {
        results[i] = await fn(items[i], i)
      } catch (err) {
        next = items.length // yeni iş başlatma
        throw err
      }
    }
  }

  const count = Math.min(limit, items.length)
  await Promise.all(Array.from({ length: count }, worker))
  return results
}
```

```ts
const pages = await mapWithConcurrency(urls, 5, (url) => fetch(url).then((r) => r.text()))
```

### Parçalara bölmekten farkı

`[10 sn, 1 sn, 1 sn]` süren üç işi bir parçaya koyarsan iki yer 9 saniye boş durur. Worker yaklaşımında boşalan worker hemen sıradaki işi alır.

### Neden yarış yok?

JavaScript aynı thread’de tek bir kod parçası çalıştırır. Kontrol ile `next++` arasında `await` yoktur, araya başka worker giremez. ==Arada `await` olsaydı aynı index iki kez alınabilirdi.==

### Hata politikası

Kod ilk hatada reject olur ve yeni iş başlatmaz. Yoldaki işler ise sürer, çünkü promise iptal edilemez. Seçenekler:

- **Hepsini topla:** hatayı worker içinde yakala, `{ status, reason }` olarak yaz.
- **Gerçekten durdur:** ortak bir `AbortController` sinyalini `fn` içine geçir.
- **Tekrar dene:** `fn`’i üstel bekleme yapan bir fonksiyonla sar.

### Eşzamanlılık sınırı ile hız sınırı farklıdır

“Aynı anda en fazla 5” ile “saniyede en fazla 10” aynı şey değildir. Hızlı biten istekler ilk kuralı bozmadan saniyede yüzlerce olabilir. Hız sınırı için token bucket gibi bir yöntem gerekir.

Süre yaklaşık olarak toplam iş süresinin `limit` değerine bölümüdür, alt sınırı en uzun iştir. Bellek O(n). Aynı fikri hazır veren paket `p-limit`, kuyruk tarafındaki karşılığı BullMQ worker’ının `concurrency` ayarıdır.

## Aklında kalsın

- N worker, tek ortak sayaç.
- Index almak ile kontrol arasında `await` olmasın.
- Sonuç index’e yazılır.
- Hata politikasını baştan söyle.

## Tuzaklar

- Sonuçları `push` ile toplamak.
- Sabit parçalarla ilerleyip buna havuz demek.

## Devamı sorulabilir

- `AbortSignal` desteğini nasıl eklersin?
- Saniyelik hız sınırını bu yapıya nasıl katarsın?
