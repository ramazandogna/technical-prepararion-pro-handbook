---
id: be-node-memory-leak
baslik: Node servisinin belleği her gün artıyor ve çöküyor. Sızıntıyı nasıl bulursun?
soru_en: A Node service's memory grows every day until it is killed. How do you find the leak, and where is it in this code?
konu: backend
zorluk: zor
onem: iyi
tur: hata-bul
dakika: 8
etiketler: ["node","bellek","heap-snapshot","v8","gc"]
kaynaklar: ["repo:software-engineering-roadmap/gates/02-node-internals.md"]
ilgili: ["be-streams-backpressure","be-event-loop-phases","be-api-observability"]
sahip: w5
---
## Soru

Servis birkaç günde bir “JavaScript heap out of memory” ile düşüyor. Bu kodda sızıntı nerede? Gerçek bir serviste nasıl bulursun?

```js
const cache = new Map()

app.get('/users/:id', async (req, res) => {
  const key = req.originalUrl
  if (!cache.has(key)) cache.set(key, await loadUser(req.params.id))
  bus.on('user-updated', () => cache.delete(key))
  res.json(cache.get(key))
})
```

## İpuçları

1. Çöp toplayıcı neyi siler: kullanılmayanı mı, ulaşılamayanı mı?
2. `/users/1?t=1`, `/users/1?t=2` istekleri kaç kayıt oluşturur?
3. Her istekte bir dinleyici ekleniyor. Kim kaldırıyor?
4. İki ayrı anda heap fotoğrafı alıp karşılaştırırsan ne görürsün?

## Kısa cevap

İki sızıntı var: sınırı olmayan `Map` ve her istekte eklenip hiç kaldırılmayan olay dinleyicisi. ==Çöp toplayıcı kullanılmayan değil, ulaşılamayan nesneyi siler.== Gerçek serviste yük altında iki heap snapshot alır, aralarında büyüyen nesne türünü ve onu tutan referansı bulurum.

## Cevap

### Düzeltme

```js
import { LRUCache } from 'lru-cache'

const cache = new LRUCache({ max: 5_000, ttl: 60_000 })
bus.on('user-updated', (e) => cache.delete(e.userId))   // bir kez, modül açılırken

app.get('/users/:id', async (req, res) => {
  const id = req.params.id
  let user = cache.get(id)
  if (!user) cache.set(id, (user = await loadUser(id)))
  res.json(user)
})
```

Anahtar artık URL değil id. İstemci rastgele parametre ekleyerek belleği dolduramaz.

Node, aynı olaya 10’dan fazla dinleyici eklenince `MaxListenersExceededWarning` yazar. Sınırı yükseltip susturma, çoğu zaman gerçek bir sızıntıdır.

### Sık nedenler

| Neden | Örnek |
|---|---|
| Sınırsız koleksiyon | Modül düzeyinde `Map` ya da dizi |
| Dinleyici | `on` var, `off` yok |
| Zamanlayıcı | `clearInterval` unutulmuş |
| Closure | Büyük nesneyi tutan callback |
| Bitmeyen promise | Hiç çözülmeyen `await` zinciri |
| Stream | Backpressure yok |

### Adım adım bul

1. **Şekle bak.** GC sonrası taban sürekli yükseliyorsa sızıntı olabilir. Testere dişi normaldir.

```js
const { rss, heapUsed, external, arrayBuffers } = process.memoryUsage()
```

`heapUsed` artıyorsa JavaScript nesneleridir. Yalnızca `rss`, `external` ya da `arrayBuffers` artıyorsa `Buffer` ya da native eklentiye bak, heap snapshot onu tam göstermez.

2. **Yerelde yeniden üret.** `autocannon` ile yük ver, bekle, GC’nin çalışmasına izin ver.

3. **İki snapshot al:**

```bash
node --heapsnapshot-signal=SIGUSR2 server.js
kill -USR2 <pid>     # ısındıktan sonra
# 10.000 istek daha
kill -USR2 <pid>
```

4. Chrome DevTools, Memory sekmesinde ikisini aç ve **Comparison** görünümünü seç. `# Delta` yüksek olan türü bul.

5. Alttaki **Retainers** bölümü nesneyi kimin tuttuğunu gösterir: `Map` → `cache` → modül.

- **Shallow size:** nesnenin kendi boyutu.
- **Retained size:** o silinirse boşalacak toplam.

==Snapshot alırken süreç durur ve ek bellek ister.== Üretimde trafikten çıkarılmış tek bir kopyada yap. Dosyada kullanıcı verisi ve token bulunur, öyle sakla.

Çökme anını yakalamak için `--heapsnapshot-near-heap-limit=1` kullanılabilir.

### Sızıntı değilse

Bellek bir süre artıp sabitleniyorsa yalnızca cache ısınmıştır. Container’da heap sınırını pod sınırının altında tut, örneğin 1 GB pod için `--max-old-space-size=700`. Böylece sebepsiz `OOMKilled` yerine anlaşılır bir hata alırsın.

## Aklında kalsın

- Ulaşılabilen nesne silinmez.
- Her cache’in sınırı olmalı.
- İki snapshot, fark, retainer.
- `heapUsed` ile `rss`’i ayır.

## Tuzaklar

- Belleği artırıp ya da gece yeniden başlatıp sorunu kapatmak.
- Tek snapshot’a bakıp en büyük nesneyi suçlamak.

## Devamı sorulabilir

- `WeakMap` hangi sızıntıyı çözer, hangisini çözmez?
- Genç ve yaşlı nesil GC arasındaki fark nedir?
