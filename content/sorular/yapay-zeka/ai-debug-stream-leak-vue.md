---
id: ai-debug-stream-leak-vue
baslik: Kullanıcı sayfadan çıkınca token’lar neden akmaya devam ediyor?
soru_en: Answers from the previous document flash into the new one, and the LLM bill is higher than expected. Find the bugs in this composable and fix them.
konu: yapay-zeka
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 8
etiketler: ["ai","vue","react","streaming","abortcontroller","memory-leak","race-condition"]
kaynaklar: ["ios:ai-debug-stream-leak-vue"]
ilgili: ["ai-streaming-endpoint-to-ui","ai-streaming-ui-states","ai-cost-latency-rate-limits"]
sahip: w7
---
## Soru

Kullanıcılar cevap akarken dokümanlar arasında geziniyor. İki şikâyet var:

- **Önceki** dokümanın cevabı yenisinin içinde beliriyor.
- LLM faturası, tamamlanan cevap sayısına göre fazla yüksek.

Bu composable’daki hataları bul ve düzelt.

```ts
export function useAnswer(docId: Ref<string>) {
  const text = ref('')

  watch(docId, async (id) => {
    text.value = ''
    const res = await fetch('/api/answer?doc=' + id)
    const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader()
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      text.value += value
    }
  }, { immediate: true })

  return { text }
}
```

## İpuçları

1. `docId` A’dan B’ye geçince, hâlâ A’yı okuyan döngüye ne olur?
2. İki döngü aynı `ref`’e yazıyor. Eskisini ne durduruyor?
3. Vue 3.5, watcher yeniden çalışmadan ve durunca çağrılan bir temizlik fonksiyonu sunar.
4. Her çalışmada bir `AbortController` oluştur ve temizliği ilk `await`’ten **önce** kaydet.

## Kısa cevap

Önceki akış hiç iptal edilmiyor. Eski döngü aynı `ref`’e yazmaya, sunucu da token üretmeye devam ediyor. ==Her async effect’in onu iptal edebilen bir sahibi olmalı:== burada o sahip watcher temizliğidir.

## Cevap

### İki çalışmayı izle

```text
docId = A  →  döngü 1 başlar, text += "A..."
docId = B  →  text = '', döngü 2 başlar
              döngü 1 hâlâ okuyor → text += "A..."   ← karışan metin
              döngü 1'in bağlantısı açık → sunucu üretmeye devam eder ← fatura
```

1. **Race condition:** iki döngü aynı state’e yazıyor.
2. **Sızıntı ve maliyet:** terk edilen istek açık kalıyor. Bileşen unmount olsa da durmuyor.
3. **Ek eksik:** `res.ok` kontrolü yok, hata sayfası cevap gibi ekrana akar.

### Düzeltilmiş hali

```ts
import { onWatcherCleanup, ref, watch, type Ref } from 'vue'

export function useAnswer(docId: Ref<string>) {
  const text = ref('')
  const error = ref<string | null>(null)

  watch(docId, async (id) => {
    const ac = new AbortController()
    onWatcherCleanup(() => ac.abort()) // ilk await'ten önce
    text.value = ''
    error.value = null
    try {
      const res = await fetch('/api/answer?doc=' + encodeURIComponent(id), { signal: ac.signal })
      if (!res.ok || !res.body) throw new Error('HTTP ' + res.status)
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        text.value += value
      }
    } catch (e) {
      if (!ac.signal.aborted) error.value = (e as Error).message // iptal hata değildir
    }
  }, { immediate: true })

  return { text, error }
}
```

`onWatcherCleanup` Vue 3.5 ile geldi ve senkron çağrılmalı. Öncesinde aynı işi callback’in üçüncü parametresi `onCleanup` yapar. `setup` içinde kurulan watcher unmount’ta durur, temizlik o anda da çalışır.

### Sunucu yarısı

==Yalnız istemciyi iptal etmek faturayı düşürmez.== Sunucu bağlantının kapandığını görüp model çağrısını da iptal etmeli (`res.on('close')`).

### React karşılığı

```tsx
useEffect(() => {
  const ac = new AbortController()
  setText('')
  streamDoc(docId, (t) => setText((prev) => prev + t), ac.signal)
    .catch((e) => { if (!ac.signal.aborted) setError(e.message) })
  return () => ac.abort()
}, [docId])
```

## Aklında kalsın

- Aynı state’e yazan eski async iş race condition’dır.
- Çalışma başına bir `AbortController`.
- Temizliği ilk `await`’ten önce kaydet.
- Sunucu da kopmada üretimi durdurmalı.

## Tuzaklar

- Yalnızca “son id bu mu?” bayrağı koymak. Karışmayı gizler, istek açık kalır.
- `onWatcherCleanup`’ı `await`’ten sonra çağırmak.
- İptali kullanıcıya hata olarak göstermek.

## Devamı sorulabilir

- Bunu React hook olarak nasıl yazarsın?
- Kullanıcı geri dönerse yarım cevabı nereden gösterirsin?

## Kaynaklar

- [Vue: Side effect cleanup](https://vuejs.org/guide/essentials/watchers.html#side-effect-cleanup)
