---
id: js-mc-event-emitter
baslik: on, off, once ve emit destekleyen tip güvenli bir EventEmitter yazar mısın?
soru_en: Build a small typed EventEmitter with on, off, once and emit. on should return an unsubscribe function.
konu: javascript
zorluk: orta
onem: sart
tur: kod
dakika: 15
etiketler: ["event-emitter","pub-sub","typescript","observer"]
kaynaklar: ["ios:js-mc-event-emitter","sbe:fe-coding-event-emitter"]
ilgili: ["js-memory-gc-weak-collections","ts-generics-constraints-keyof","fe-js-closure"]
sahip: w2
---
## Soru

TypeScript ile küçük bir `Emitter` yaz:

- `on` aboneliği bitiren bir fonksiyon döndürsün.
- `once` ile eklenen listener, `off(event, fn)` ile de kaldırılabilsin.
- Bir listener `emit` sırasında kendini kaldırırsa diğerleri atlanmasın.
- Olay adı ve payload tipleri derleme zamanında denetlensin.

## İpuçları

1. Olay adından listener listesine giden yapı ne olmalı? Aynı fonksiyon iki kez eklenebilsin mi?
2. `once` için `fn`’i başka bir fonksiyonla sararsan `off` onu nasıl bulacak?
3. Diziyi gezerken eleman silmek bir sonraki elemanı atlatır. Neyin üzerinde gezmelisin?
4. Kayıt biçimi `{ fn, once }` olsun. `emit` listenin kopyası üzerinde dönsün ve `once` kayıtlarını çağırmadan önce silsin.

## Kısa cevap

Olay adından `{ fn, once }` listesine giden bir `Map` tutarım. ==`emit` listenin kopyasında döner, böylece listener’lar o sırada güvenle ayrılabilir.== Olay haritası generic olduğu için yanlış payload derlenmez.

## Cevap

### Kod

```ts
type Listener<A extends unknown[]> = (...args: A) => void
type Entry = { fn: Listener<any[]>; once: boolean }

class Emitter<Events extends Record<string, unknown[]>> {
  private listeners = new Map<keyof Events, Entry[]>()

  on<K extends keyof Events>(event: K, fn: Listener<Events[K]>): () => void {
    return this.add(event, { fn, once: false })
  }

  once<K extends keyof Events>(event: K, fn: Listener<Events[K]>): () => void {
    return this.add(event, { fn, once: true })
  }

  off<K extends keyof Events>(event: K, fn: Listener<Events[K]>): void {
    const entry = this.listeners.get(event)?.find((e) => e.fn === fn)
    if (entry) this.remove(event, entry)
  }

  emit<K extends keyof Events>(event: K, ...args: Events[K]): boolean {
    const list = this.listeners.get(event)
    if (!list) return false
    for (const entry of [...list]) {
      if (entry.once) this.remove(event, entry) // çağırmadan önce sil
      entry.fn(...args)
    }
    return true
  }

  private add(event: keyof Events, entry: Entry): () => void {
    const list = this.listeners.get(event) ?? []
    list.push(entry)
    this.listeners.set(event, list)
    return () => this.remove(event, entry)
  }

  private remove(event: keyof Events, entry: Entry): void {
    const list = this.listeners.get(event)
    const i = list?.indexOf(entry) ?? -1
    if (!list || i === -1) return
    list.splice(i, 1)
    if (list.length === 0) this.listeners.delete(event)
  }
}
```

### Kullanım

```ts
const bus = new Emitter<{ login: [userId: string]; logout: [] }>()
const stop = bus.on('login', (id) => console.log(id.toUpperCase()))

bus.emit('login', 'u_1') // U_1
// bus.emit('login', 42)  derlenmez: number, string değil
stop()
bus.emit('login', 'u_2') // kimse dinlemiyor, false döner
```

### Kararlar

- **`once` bayrağı:** sarmalayıcı fonksiyon yazsaydın `off(event, fn)` asıl fonksiyonu bulamazdı.
- **Önce sil, sonra çağır:** listener içinden aynı olay yeniden yayılırsa `once` ikinci kez çalışmaz.
- **Dizi mi, Set mi?** Node’un `EventEmitter`’ı aynı fonksiyonu iki kez kabul eder. `Set` tekrarları eler. İkisi de olur, seçimini söyle.
- **Hata:** bir listener hata fırlatırsa döngü durur ve hata `emit` çağrısından çıkar. Node da böyle davranır. Yalıtım istiyorsan her çağrıyı `try/catch` ile sar.

`on` O(1), `off` ve `emit` listener sayısına göre O(n) çalışır.

### Bellek

==Kaldırılmayan listener, yakaladığı her şeyi bellekte tutar.== React’te `useEffect` içinden `return bus.on(...)` yaz, Vue’da `onUnmounted` içinde bırak. React bileşeni dışarıdaki bir değeri dinliyorsa `useSyncExternalStore` daha doğru araçtır. Node bir olayda 10’dan fazla listener görünce sızıntı uyarısı verir.

## Aklında kalsın

- `Map<olay, kayıt listesi>` ve `once` bayrağı.
- `emit` kopya üzerinde döner.
- `on` aboneliği bitiren fonksiyonu döndürür.
- Payload tipleri demet olarak olay haritasında durur.

## Tuzaklar

- Gezdiğin diziden eleman silmek. Bir sonraki listener atlanır.
- Abonelikten hiç çıkmamak.

## Devamı sorulabilir

- `user:*` gibi joker olayları nasıl desteklersin?
- Bu yapı ile DOM’un `EventTarget`’ı arasında ne fark var?
