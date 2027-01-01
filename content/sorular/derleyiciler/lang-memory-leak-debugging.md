---
id: lang-memory-leak-debugging
baslik: Node worker birkaç saatte bir OOM oluyor. Üç sızıntıyı bul
soru_en: A Node worker's memory grows until it is OOM-killed every few hours. Find the leaks and explain how you would find them in production.
konu: derleyiciler
zorluk: zor
onem: iyi
tur: hata-bul
dakika: 8
etiketler: ["memory-leak","node","heap-snapshot","puppeteer","closure"]
kaynaklar: ["ios:lang-memory-leak-debugging"]
ilgili: ["lang-gc-generational","js-memory-gc-weak-collections","os-virtual-memory-paging"]
sahip: w4
---
## Soru

Worker’ın belleği sürekli artıyor. Koddaki sızıntıları bul, GC’nin neden temizleyemediğini açıkla ve genel yöntemini anlat.

```ts
const cache = new Map<string, Result>()
const emitter = new EventEmitter()

export async function processJob(job: Job) {
  const page = await browser.newPage()
  await page.goto(job.url)
  const html = await page.content()           // ~2 MB

  emitter.on('shutdown', () => {
    console.log('job', job.id, 'html size', html.length)
  })

  const result = match(html)
  cache.set(job.id, result)                   // id’ler benzersiz
  return result
}
```

## İpuçları

1. Her işten sonra geride kalan, yani yalnız büyüyen şeyleri ara.
2. Listener fonksiyonu hangi değişkenlere dokunuyor? Onları kim yaşatıyor?
3. Sızan her şey V8 heap’inde midir? Chromium sekmesi nerede yaşar?

## Kısa cevap

Üç sızıntı var: her iş bir listener ekleyip 2 MB’lık `html`’i closure ile tutuyor, `cache` hiç küçülmüyor, `page` kapatılmıyor. ==GC görevini yapıyor: bu nesnelere hâlâ ulaşılabiliyor.== Genelde heap snapshot karşılaştırıp nesneyi kimin tuttuğuna bakarım.

## Cevap

### Üç sızıntı

1. **Listener:** `emitter` modül düzeyinde olduğu için hep yaşar. Listener’larını, onlar da `job` ve `html`’i yaşatır. 10’dan fazla listener eklenince Node’un verdiği `MaxListenersExceededWarning` bunun işaretidir.
2. **Sınırsız cache:** id’ler benzersizdir, hiçbir kayıt yeniden kullanılmaz ve silinmez. `WeakMap` çözmez, anahtarı string olamaz.
3. **Kapanmayan sayfa:** sekme Chromium process’inde yaşar. Node heap’i normal görünürken container’ın belleği dolar.

### Düzeltme

```ts
const cache = new LRUCache<string, Result>({ max: 5_000, ttl: 60 * 60_000 })

export async function processJob(job: Job) {
  const page = await browser.newPage()
  try {
    await page.goto(job.url)
    const result = match(await page.content())
    cache.set(job.id, result)
    return result
  } finally {
    await page.close()          // hata olsa da
  }
}
```

Kapanışta iş bilgisi gerekiyorsa tek bir listener ve aktif id’leri tutan bir `Set` yeterlidir, iş bitince id silinir.

### Genel yöntem

**1. Hangi bellek artıyor?**

```js
setInterval(() => {
  const { rss, heapUsed, external } = process.memoryUsage()
  console.log({ rss, heapUsed, external })
}, 30_000).unref()
```

- `heapUsed` artıyor: JavaScript nesnesi sızıyor.
- Yalnız `rss` ya da `external` artıyor: `Buffer`, native modül.
- İkisi de sabit, container doluyor: alt process.

**2. Snapshot karşılaştır.** `--inspect` ile bağlan ya da `v8.writeHeapSnapshot()` çağır. Yük altında aralıklarla üç kez al, DevTools’ta “Comparison” görünümünde artan türü bul.

**3. Kimin tuttuğuna bak.** Retainers bölümü zinciri gösterir: `EventEmitter` ► listener ► closure ► `html`. Retained size, nesne silinirse açılacak toplam yerdir.

Snapshot alınırken process durur ve ek bellek ister. Dosya kullanıcı verisi de içerir, paylaşma.

### Geçici önlem

Worker’ı N işten sonra yeniden başlatmak zaman kazandırır. ==Yeniden başlatma ve `--max-old-space-size` artırma teşhis değildir, kök nedeni bulana kadar köprüdür.==

## Aklında kalsın

- Leak = istemeden ulaşılabilir kalan nesne.
- Uzun yaşayan nesneye listener ekliyorsan kaldır.
- Her cache’in sınırı olmalı.
- Kaynak kapatma `finally` içinde.

## Tuzaklar

- GC’yi suçlamak.
- Yalnız `heapUsed` izlemek.

## Devamı sorulabilir

- CI’da sızıntıyı nasıl yakalarsın?
- `setInterval` temizlenmeyen bir React bileşeni aynı sorunu nasıl üretir?
